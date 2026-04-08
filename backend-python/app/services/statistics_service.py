"""
Statistics and anomaly detection service using NumPy/Pandas.

This service performs accurate calculations on FULL datasets,
regardless of size. Results can then be sent to LLMs for interpretation.
"""
import logging
from typing import List, Dict, Any, Optional, Literal
import numpy as np
import pandas as pd
from scipy import stats

logger = logging.getLogger(__name__)


class StatisticsService:
    """
    Service for statistical analysis of well-log data.

    Uses NumPy/Pandas for fast, accurate calculations on full datasets.
    """

    @staticmethod
    def calculate_statistics(
        data: List[Dict[str, Any]],
        curves: List[str]
    ) -> Dict[str, Dict[str, float]]:
        """
        Calculate comprehensive statistics for specified curves.

        Args:
            data: List of {depth: float, values: {curve: value, ...}}
            curves: List of curve names to analyze

        Returns:
            Dictionary of {curve: {stat_name: value, ...}}

        Example:
            {
                "TOTAL_GAS": {
                    "count": 1000,
                    "mean": 5234.56,
                    "std": 1250.23,
                    "min": 100.0,
                    "max": 15000.0,
                    "median": 5100.0,
                    "q1": 4200.0,
                    "q3": 6300.0
                }
            }
        """
        results = {}

        for curve in curves:
            # Extract curve values (filter out null values)
            values = []
            for point in data:
                val = point["values"].get(curve)
                if val is not None and not np.isnan(val) and val != -9999.0:
                    values.append(val)

            if not values:
                logger.warning(f"No valid data for curve {curve}")
                continue

            # Convert to numpy array for fast computation
            arr = np.array(values)

            # Calculate statistics
            results[curve] = {
                "count": len(arr),
                "mean": float(np.mean(arr)),
                "std": float(np.std(arr)),
                "min": float(np.min(arr)),
                "max": float(np.max(arr)),
                "median": float(np.median(arr)),
                "q1": float(np.percentile(arr, 25)),
                "q3": float(np.percentile(arr, 75)),
                "percentile_25": float(np.percentile(arr, 25)),
                "percentile_75": float(np.percentile(arr, 75))
            }

        return results

    @staticmethod
    def detect_anomalies_zscore(
        data: List[Dict[str, Any]],
        curve: str,
        threshold: float = 3.0
    ) -> List[Dict[str, Any]]:
        """
        Detect anomalies using Z-score method.

        Points with |z-score| > threshold are considered anomalies.

        Args:
            data: Well data points
            curve: Curve name to analyze
            threshold: Z-score threshold (default: 3.0)

        Returns:
            List of anomaly points with depth, value, and z-score
        """
        # Extract values with depths
        points = []
        for point in data:
            val = point["values"].get(curve)
            if val is not None and not np.isnan(val) and val != -9999.0:
                points.append({
                    "depth": point["depth"],
                    "value": val
                })

        if len(points) < 3:
            return []

        # Calculate z-scores
        values = np.array([p["value"] for p in points])
        z_scores = np.abs(stats.zscore(values))

        # Find anomalies
        anomalies = []
        for i, z in enumerate(z_scores):
            if z > threshold:
                anomalies.append({
                    "depth": float(points[i]["depth"]),
                    "value": float(points[i]["value"]),
                    "z_score": float(z)
                })

        return anomalies

    @staticmethod
    def detect_anomalies_iqr(
        data: List[Dict[str, Any]],
        curve: str,
        multiplier: float = 1.5
    ) -> List[Dict[str, Any]]:
        """
        Detect anomalies using IQR (Interquartile Range) method.

        Points outside [Q1 - multiplier*IQR, Q3 + multiplier*IQR] are anomalies.

        Args:
            data: Well data points
            curve: Curve name to analyze
            multiplier: IQR multiplier (default: 1.5)

        Returns:
            List of anomaly points with depth, value, and expected range
        """
        # Extract values with depths
        points = []
        for point in data:
            val = point["values"].get(curve)
            if val is not None and not np.isnan(val) and val != -9999.0:
                points.append({
                    "depth": point["depth"],
                    "value": val
                })

        if len(points) < 4:
            return []

        values = np.array([p["value"] for p in points])

        # Calculate IQR
        q1 = np.percentile(values, 25)
        q3 = np.percentile(values, 75)
        iqr = q3 - q1

        # Define bounds
        lower_bound = q1 - multiplier * iqr
        upper_bound = q3 + multiplier * iqr

        # Find anomalies
        anomalies = []
        for point in points:
            val = point["value"]
            if val < lower_bound or val > upper_bound:
                anomalies.append({
                    "depth": float(point["depth"]),
                    "value": float(val),
                    "expected_range": {
                        "lower": float(lower_bound),
                        "upper": float(upper_bound)
                    }
                })

        return anomalies

    @staticmethod
    def detect_anomalies(
        data: List[Dict[str, Any]],
        curve: str,
        method: Literal["zscore", "iqr"] = "zscore",
        threshold: float = 3.0
    ) -> List[Dict[str, Any]]:
        """
        Detect anomalies using specified method.

        Args:
            data: Well data points
            curve: Curve name
            method: Detection method ('zscore' or 'iqr')
            threshold: Threshold for detection

        Returns:
            List of anomaly points
        """
        if method == "zscore":
            return StatisticsService.detect_anomalies_zscore(data, curve, threshold)
        elif method == "iqr":
            return StatisticsService.detect_anomalies_iqr(data, curve, threshold)
        else:
            raise ValueError(f"Unknown anomaly detection method: {method}")

    @staticmethod
    def calculate_correlation(
        data: List[Dict[str, Any]],
        curve1: str,
        curve2: str
    ) -> Optional[float]:
        """
        Calculate Pearson correlation between two curves.

        Args:
            data: Well data points
            curve1: First curve name
            curve2: Second curve name

        Returns:
            Correlation coefficient (-1 to 1), or None if insufficient data
        """
        # Extract paired values
        values1 = []
        values2 = []

        for point in data:
            val1 = point["values"].get(curve1)
            val2 = point["values"].get(curve2)

            if (val1 is not None and val2 is not None and
                not np.isnan(val1) and not np.isnan(val2) and
                val1 != -9999.0 and val2 != -9999.0):
                values1.append(val1)
                values2.append(val2)

        if len(values1) < 2:
            return None

        # Calculate Pearson correlation
        correlation = np.corrcoef(values1, values2)[0, 1]
        return float(correlation) if not np.isnan(correlation) else None

    @staticmethod
    def calculate_trend(
        data: List[Dict[str, Any]],
        curve: str
    ) -> Optional[Dict[str, float]]:
        """
        Calculate linear trend (slope and intercept).

        Args:
            data: Well data points
            curve: Curve name

        Returns:
            Dict with 'slope' and 'intercept', or None if insufficient data
        """
        # Extract depths and values
        depths = []
        values = []

        for point in data:
            val = point["values"].get(curve)
            if val is not None and not np.isnan(val) and val != -9999.0:
                depths.append(point["depth"])
                values.append(val)

        if len(depths) < 2:
            return None

        # Linear regression
        slope, intercept = np.polyfit(depths, values, 1)

        return {
            "slope": float(slope),
            "intercept": float(intercept)
        }

    @staticmethod
    def get_data_summary(
        data: List[Dict[str, Any]],
        curves: List[str]
    ) -> Dict[str, Any]:
        """
        Get comprehensive summary of well data.

        Args:
            data: Well data points
            curves: Curves to analyze

        Returns:
            Summary dictionary with statistics, trends, correlations
        """
        summary = {
            "total_points": len(data),
            "depth_range": {
                "min": min(p["depth"] for p in data),
                "max": max(p["depth"] for p in data)
            },
            "statistics": StatisticsService.calculate_statistics(data, curves),
            "trends": {},
            "correlations": {}
        }

        # Calculate trends
        for curve in curves:
            trend = StatisticsService.calculate_trend(data, curve)
            if trend:
                summary["trends"][curve] = trend

        # Calculate correlations between curves
        for i, curve1 in enumerate(curves):
            for curve2 in curves[i+1:]:
                corr = StatisticsService.calculate_correlation(data, curve1, curve2)
                if corr is not None:
                    summary["correlations"][f"{curve1}_vs_{curve2}"] = corr

        return summary


# Global instance
statistics_service = StatisticsService()
