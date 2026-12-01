"""
[IMPLEMENTED] Dataset Management REST APIs.
Upload custom CSV datasets, inspect active dataset metadata,
and reset to the built-in starter dataset.
"""
from datetime import UTC, datetime
import json
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from backend.automl.preprocessing import clear_active_preprocessor, load_starter_tabular_dataset
from backend.database.models_orm import ModelVersion
from backend.dependencies import get_db
from backend.models.classical_models import XGBoostModel

router = APIRouter(prefix="/datasets", tags=["Dataset Management"])

# Paths
_DATA_DIR = Path("backend/data")
_UPLOADS_DIR = _DATA_DIR / "uploads"
_ACTIVE_REGISTRY = _DATA_DIR / "active_dataset.json"
_UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _write_active(info: dict[str, Any]) -> None:
    _ACTIVE_REGISTRY.write_text(json.dumps(info, indent=2), encoding="utf-8")


def _read_active() -> dict[str, Any] | None:
    if _ACTIVE_REGISTRY.exists():
        try:
            return json.loads(_ACTIVE_REGISTRY.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            pass
    return None


def _clear_active() -> None:
    if _ACTIVE_REGISTRY.exists():
        _ACTIVE_REGISTRY.unlink()


def _validate_and_profile(df: pd.DataFrame, target_col: str) -> dict[str, Any]:
    """Validate CSV and return profile metadata."""
    if target_col not in df.columns:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Target column '{target_col}' not found. Available columns: {list(df.columns)}"
        )

    feature_cols = [c for c in df.columns if c != target_col]
    if len(feature_cols) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Dataset must have at least 2 feature columns (excluding target)."
        )

    if len(df) < 50:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Dataset too small: {len(df)} rows. Minimum 50 rows required."
        )

    # Encode low-cardinality categorical feature columns (<= 50 unique values, e.g. ocean_proximity);
    # only drop high-cardinality non-numeric columns (e.g. free text / IDs).
    categorical_mappings: dict[str, dict[str, int]] = {}
    dropped_non_numeric: list[str] = []
    for c in list(feature_cols):
        if not pd.api.types.is_numeric_dtype(df[c]):
            n_uniq = int(df[c].dropna().nunique())
            if 1 <= n_uniq <= 50:
                cats = sorted([str(x) for x in df[c].dropna().unique()])
                mapping = {cat: idx for idx, cat in enumerate(cats)}
                categorical_mappings[c] = mapping
                df[c] = df[c].astype(str).map(mapping).fillna(0).astype(float)
            else:
                dropped_non_numeric.append(c)

    if dropped_non_numeric:
        df = df.drop(columns=dropped_non_numeric)
        feature_cols = [c for c in feature_cols if c not in dropped_non_numeric]

    if len(feature_cols) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="After dropping high-cardinality non-numeric columns, fewer than 2 features remain."
        )

    # Drop rows with NaN in target first
    df = df.dropna(subset=[target_col]).copy()

    # Detect task type: classification vs regression
    y = df[target_col]
    class_labels = None
    target_stats = None
    task_type = "classification"

    if not pd.api.types.is_numeric_dtype(y):
        classes = sorted([str(x) for x in y.dropna().unique()])
        class_labels = [str(lbl) for lbl in classes]
        label_map = {lbl: idx for idx, lbl in enumerate(classes)}
        df[target_col] = y.astype(str).map(label_map).astype(int)
    else:
        n_unique = int(df[target_col].nunique())
        is_float_target = pd.api.types.is_float_dtype(df[target_col]) and not np.allclose(
            df[target_col].dropna(), np.round(df[target_col].dropna())
        )
        if n_unique > 15 or is_float_target:
            # Continuous numeric target -> Regression
            task_type = "regression"
            df[target_col] = df[target_col].astype(float)
            target_stats = {
                "min": round(float(df[target_col].min()), 4),
                "max": round(float(df[target_col].max()), 4),
                "mean": round(float(df[target_col].mean()), 4),
                "median": round(float(df[target_col].median()), 4),
            }
        else:
            # Discrete numeric classes (e.g. 0/1 or 3..8) -> Classification
            classes = sorted(df[target_col].dropna().unique().tolist())
            class_labels = [
                str(int(c)) if float(c).is_integer() else str(round(float(c), 4))
                for c in classes
            ]
            label_map = {c: idx for idx, c in enumerate(classes)}
            df[target_col] = df[target_col].map(label_map).astype(int)

    # Fill NaN features with column mean
    df[feature_cols] = df[feature_cols].fillna(df[feature_cols].mean())

    # Calculate real-world feature statistics for bounded sliders
    feature_stats = {}
    for col in feature_cols:
        s = df[col]
        mn = float(s.min())
        mx = float(s.max())
        feature_stats[col] = {
            "min": round(mn, 2),
            "max": round(mx, 2),
            "mean": round(float(s.mean()), 2),
            "median": round(float(s.median()), 2),
            "step": round(max(0.01, (mx - mn) / 100.0), 2)
        }

    if task_type == "regression":
        unique_classes = []
        num_classes = 0
        class_counts = {}
        q25 = float(df[target_col].quantile(0.25))
        q75 = float(df[target_col].quantile(0.75))
        low_rows = df[df[target_col] <= q25]
        mid_rows = df[(df[target_col] > q25) & (df[target_col] < q75)]
        high_rows = df[df[target_col] >= q75]
        sample_presets = {}
        if len(low_rows) > 0:
            sample_presets[f"Low ({round(q25, 2)})"] = [round(float(low_rows[col].median()), 2) for col in feature_cols]
        if len(mid_rows) > 0:
            sample_presets[f"Median ({round(target_stats['median'], 2)})"] = [round(float(mid_rows[col].median()), 2) for col in feature_cols]
        if len(high_rows) > 0:
            sample_presets[f"High ({round(q75, 2)})"] = [round(float(high_rows[col].median()), 2) for col in feature_cols]
    else:
        unique_classes = sorted(df[target_col].dropna().unique().astype(int).tolist())
        num_classes = len(unique_classes)
        class_counts = df[target_col].value_counts().sort_index().to_dict()
        sample_presets = {}
        for c_idx, c_val in enumerate(unique_classes):
            c_label = class_labels[c_idx] if class_labels and c_idx < len(class_labels) else f"Class {c_val}"
            class_rows = df[df[target_col] == c_val]
            if len(class_rows) > 0:
                sample_presets[c_label] = [round(float(class_rows[col].median()), 2) for col in feature_cols]

    return {
        "df": df,
        "feature_cols": feature_cols,
        "num_features": len(feature_cols),
        "num_samples": len(df),
        "task_type": task_type,
        "target_stats": target_stats,
        "num_classes": num_classes,
        "classes": unique_classes,
        "class_labels": class_labels,
        "class_distribution": {int(k): int(v) for k, v in class_counts.items()},
        "dropped_non_numeric": dropped_non_numeric,
        "categorical_mappings": categorical_mappings,
        "feature_stats": feature_stats,
        "sample_presets": sample_presets,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/upload", status_code=status.HTTP_200_OK)
async def upload_dataset(
    file: UploadFile = File(..., description="CSV file with header row"),
    target_column: str = Form(..., description="Column name to use as classification label"),
    db: Session = Depends(get_db),
):
    """
    Upload a custom CSV dataset and activate it platform-wide.
    All subsequent AutoML, SHAP/LIME, Predict, and Federated training calls
    will use this dataset instead of the built-in starter dataset.
    """
    # Validate file extension
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only .csv files are supported."
        )

    # Size guard — read up to 50 MB
    MAX_BYTES = 50 * 1024 * 1024
    content = await file.read(MAX_BYTES + 1)
    if len(content) > MAX_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds 50 MB limit."
        )

    # Parse CSV
    try:
        from io import BytesIO
        df = pd.read_csv(BytesIO(content))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to parse CSV: {exc}"
        ) from exc

    # Validate & profile
    profile = _validate_and_profile(df, target_column.strip())
    cleaned_df = profile["df"]

    # Save cleaned CSV to uploads directory
    safe_name = Path(file.filename).stem.replace(" ", "_")[:60]
    save_path = _UPLOADS_DIR / f"{safe_name}.csv"
    cleaned_df.to_csv(save_path, index=False)

    # Register as active dataset
    registry = {
        "source": "user_upload",
        "filename": file.filename,
        "saved_path": str(save_path),
        "target_column": target_column.strip(),
        "feature_columns": profile["feature_cols"],
        "num_samples": profile["num_samples"],
        "num_features": profile["num_features"],
        "task_type": profile["task_type"],
        "target_stats": profile["target_stats"],
        "num_classes": profile["num_classes"],
        "classes": profile["classes"],
        "class_labels": profile["class_labels"],
        "class_distribution": profile["class_distribution"],
        "dropped_non_numeric": profile["dropped_non_numeric"],
        "categorical_mappings": profile["categorical_mappings"],
        "feature_stats": profile["feature_stats"],
        "sample_presets": profile["sample_presets"],
    }
    _write_active(registry)

    # Invalidate model cache and preprocessor
    clear_active_preprocessor()
    try:
        from backend.api.routes_predict import clear_model_cache
        clear_model_cache()
    except Exception:
        pass

    # Immediately fit a production baseline model for this new dataset
    try:
        splits = load_starter_tabular_dataset()
        task_type = splits.task_type
        m = XGBoostModel(n_estimators=50, max_depth=4, random_state=42, task_type=task_type)
        m.fit(splits.X_train, splits.y_train)

        # Demote previous production models
        db.query(ModelVersion).filter(ModelVersion.is_production == True).update({ModelVersion.is_production: False})

        # Register new active production model
        from backend.evaluation.metrics import evaluate_model_performance
        perf = evaluate_model_performance(m, splits.X_val, splits.y_val, task_type=task_type)
        val_metrics = (
            {"r2": round(float(perf.r2 or 0.0), 4), "rmse": round(float(perf.rmse or 0.0), 4), "accuracy": round(float(perf.accuracy), 4)}
            if task_type == "regression"
            else {"accuracy": round(float(perf.accuracy), 4), "f1": round(float(perf.f1), 4)}
        )
        upload_model_name = f"{safe_name}-XGBoost-Production"
        existing_cnt = db.query(ModelVersion).filter(ModelVersion.model_name == upload_model_name).count()
        upload_ver = f"v1.0.{existing_cnt + 1}"
        while db.query(ModelVersion).filter(
            ModelVersion.model_name == upload_model_name,
            ModelVersion.version == upload_ver
        ).first() is not None:
            existing_cnt += 1
            upload_ver = f"v1.0.{existing_cnt + 1}"

        new_ver = ModelVersion(
            model_name=upload_model_name,
            version=upload_ver,
            architecture_type="xgboost",
            hyperparameters={"n_estimators": 50, "max_depth": 4, "task_type": task_type},
            validation_metrics=val_metrics,
            is_production=True,
            created_at=datetime.now(UTC)
        )
        db.add(new_ver)
        db.commit()
        db.refresh(new_ver)

        from backend.api.routes_predict import _MODEL_CACHE
        _MODEL_CACHE[new_ver.id] = m
    except Exception as exc:
        import logging
        logging.getLogger(__name__).warning("Failed to auto-train baseline model on upload: %s", exc)

    return {
        "status": "activated",
        "message": f"Dataset '{file.filename}' uploaded and activated successfully.",
        "dataset": {k: v for k, v in registry.items() if k != "df"},
    }


@router.get("/headers", status_code=status.HTTP_200_OK)
async def peek_csv_headers(
    file: UploadFile = File(..., description="CSV file to inspect column headers"),
):
    """
    Preview the column names of an uploaded CSV without activating it.
    Use this to populate the target column selector in the UI.
    """
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only .csv files are supported."
        )
    content = await file.read(4096)  # read first 4 KB — enough for headers
    try:
        from io import BytesIO
        df_head = pd.read_csv(BytesIO(content), nrows=5)
        return {
            "columns": list(df_head.columns),
            "preview_rows": df_head.fillna("").to_dict(orient="records")
        }
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to parse CSV headers: {exc}"
        ) from exc


@router.get("/active", status_code=status.HTTP_200_OK)
def get_active_dataset():
    """
    Return metadata of the currently active dataset.
    Returns the built-in breast cancer profile if no user dataset is uploaded.
    """
    info = _read_active()
    if info:
        return info

    # Describe the built-in dataset
    from sklearn.datasets import load_breast_cancer
    bc = load_breast_cancer()
    feature_cols = [str(f) for f in bc.feature_names]
    df_bc = pd.DataFrame(bc.data, columns=feature_cols)

    feature_stats = {}
    for col in feature_cols:
        s = df_bc[col]
        mn = float(s.min())
        mx = float(s.max())
        feature_stats[col] = {
            "min": round(mn, 2),
            "max": round(mx, 2),
            "mean": round(float(s.mean()), 2),
            "median": round(float(s.median()), 2),
            "step": round(max(0.01, (mx - mn) / 100.0), 2)
        }

    sample_presets = {
        "Malignant (Class 1)": [round(float(df_bc[bc.target == 1][col].median()), 2) for col in feature_cols],
        "Benign (Class 0)": [round(float(df_bc[bc.target == 0][col].median()), 2) for col in feature_cols]
    }

    return {
        "source": "builtin",
        "filename": "Wisconsin Diagnostic Breast Cancer (sklearn)",
        "target_column": "diagnosis_malignant",
        "feature_columns": feature_cols,
        "num_samples": bc.data.shape[0],
        "num_features": bc.data.shape[1],
        "task_type": "classification",
        "target_stats": None,
        "num_classes": 2,
        "classes": [0, 1],
        "class_labels": ["Benign", "Malignant"],
        "class_distribution": {
            int(k): int(v)
            for k, v in zip(*np.unique(bc.target, return_counts=True))
        },
        "dropped_non_numeric": [],
        "feature_stats": feature_stats,
        "sample_presets": sample_presets,
    }


@router.delete("/reset", status_code=status.HTTP_200_OK)
def reset_to_builtin():
    """
    Remove any uploaded dataset and revert the platform to the built-in
    Wisconsin Diagnostic Breast Cancer starter dataset.
    """
    _clear_active()
    # Clean uploads directory (keep .gitkeep)
    for f in _UPLOADS_DIR.iterdir():
        if f.name != ".gitkeep" and f.suffix == ".csv":
            f.unlink(missing_ok=True)

    try:
        from backend.api.routes_predict import clear_model_cache
        clear_model_cache()
    except Exception:
        pass

    return {
        "status": "reset",
        "message": "Reverted to built-in Wisconsin Diagnostic Breast Cancer dataset."
    }
