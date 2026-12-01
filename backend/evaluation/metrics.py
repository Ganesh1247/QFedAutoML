from dataclasses import dataclass
from typing import Any

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
)
from sqlalchemy.orm import Session

from backend.database.models_orm import Metric
from backend.models.base_model import BaseModelWrapper


@dataclass
class ClassificationMetrics:
    accuracy: float
    precision: float
    recall: float
    f1: float
    roc_auc: float | None
    confusion_matrix: list[list[int]]
    r2: float | None = None
    rmse: float | None = None
    mae: float | None = None


def compute_classification_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_prob: np.ndarray | None = None
) -> dict[str, Any]:
    """
    Calculate full suite of classification metrics (binary and multiclass).
    """
    is_binary = len(np.unique(y_true)) <= 2
    avg_mode = "binary" if is_binary else "weighted"
    acc = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, average=avg_mode, zero_division=0))
    rec = float(recall_score(y_true, y_pred, average=avg_mode, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, average=avg_mode, zero_division=0))
    cm = confusion_matrix(y_true, y_pred).tolist()

    result = {
        "accuracy": acc,
        "precision": prec,
        "recall": rec,
        "f1": f1,
        "confusion_matrix": cm
    }

    if y_prob is not None:
        try:
            if y_prob.ndim == 2 and y_prob.shape[1] == 2:
                roc_auc = float(roc_auc_score(y_true, y_prob[:, 1]))
            elif y_prob.ndim == 2 and y_prob.shape[1] > 2:
                roc_auc = float(roc_auc_score(y_true, y_prob, multi_class="ovr", average="weighted"))
            else:
                roc_auc = float(roc_auc_score(y_true, y_prob))
            result["roc_auc"] = roc_auc
        except (ValueError, TypeError):
            result["roc_auc"] = None

    return result


def log_metrics_to_db(
    db: Session,
    metrics: dict[str, Any],
    experiment_id: int | None = None,
    round_id: int | None = None,
    job_id: int | None = None,
    step: int = 0
) -> list[Metric]:
    """
    Persist all scalar metrics into the database metrics table.
    """
    persisted_records = []
    for metric_name, val in metrics.items():
        if isinstance(val, (int, float)) and val is not None and not np.isnan(val):
            record = Metric(
                experiment_id=experiment_id,
                round_id=round_id,
                job_id=job_id,
                metric_name=metric_name,
                metric_value=float(val),
                step=step
            )
            db.add(record)
            persisted_records.append(record)

    db.commit()
    return persisted_records


def evaluate_and_log(
    db: Session,
    model: BaseModelWrapper,
    X_test: np.ndarray,
    y_test: np.ndarray,
    experiment_id: int | None = None,
    step: int = 0
) -> dict[str, Any]:
    """
    Run evaluation on test data, compute metrics, and log scalar metrics to the database.
    """
    y_pred = model.predict(X_test)
    y_prob = None
    try:
        y_prob = model.predict_proba(X_test)
    except (AttributeError, ValueError, NotImplementedError):
        y_prob = None

    metrics = compute_classification_metrics(y_true=y_test, y_pred=y_pred, y_prob=y_prob)
    log_metrics_to_db(
        db=db,
        metrics=metrics,
        experiment_id=experiment_id,
        step=step
    )
    return metrics


def evaluate_model_performance(
    model: BaseModelWrapper,
    X_test: np.ndarray,
    y_test: np.ndarray,
    task_type: str | None = None
) -> ClassificationMetrics:
    """
    Evaluate model and return structured metrics dataclass (supports both classification and regression).
    """
    inferred_task = task_type or getattr(model, "task_type", "classification")
    y_pred = model.predict(X_test)

    if inferred_task == "regression":
        r2 = float(r2_score(y_test, y_pred))
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
        mae = float(mean_absolute_error(y_test, y_pred))
        return ClassificationMetrics(
            accuracy=max(0.0, r2),
            precision=max(0.0, r2),
            recall=max(0.0, r2),
            f1=max(0.0, r2),
            roc_auc=None,
            confusion_matrix=[],
            r2=r2,
            rmse=rmse,
            mae=mae
        )

    y_prob = None
    try:
        y_prob = model.predict_proba(X_test)
    except (AttributeError, ValueError, NotImplementedError):
        y_prob = None

    metrics_dict = compute_classification_metrics(y_true=y_test, y_pred=y_pred, y_prob=y_prob)
    return ClassificationMetrics(
        accuracy=metrics_dict["accuracy"],
        precision=metrics_dict["precision"],
        recall=metrics_dict["recall"],
        f1=metrics_dict["f1"],
        roc_auc=metrics_dict.get("roc_auc"),
        confusion_matrix=metrics_dict["confusion_matrix"]
    )

