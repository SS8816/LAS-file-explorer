"""
LAS file parser using lasio library.
Much more robust than custom parsing.
"""
from typing import Dict, List, Any
import math
import lasio
from io import StringIO


class LASParseError(Exception):
    """Raised when LAS file parsing fails."""
    pass


class ParsedLAS:
    """Structured LAS file data."""

    def __init__(self, las: lasio.LASFile):
        self.las = las
        self._parse()

    def _parse(self):
        """Extract data from lasio LASFile object."""
        # Version information - convert numpy types to native Python types
        self.version = str(self.las.version["VERS"].value) if "VERS" in self.las.version else "2.0"
        self.wrap = str(self.las.version["WRAP"].value) if "WRAP" in self.las.version else "NO"

        # Well information
        self.well_info = {}
        for item in self.las.well:
            self.well_info[item.mnemonic] = item.value

        # Curves (log channels)
        self.curves = []
        for curve in self.las.curves:
            self.curves.append({
                "name": curve.mnemonic,
                "unit": curve.unit or "UNKN",
                "description": curve.descr or "",
                "api_code": curve.API_code or ""
            })

        # Data (as depth-indexed dictionary)
        self.data = self._extract_data()

    def _extract_data(self) -> List[Dict[str, Any]]:
        """
        Extract data as list of depth-indexed dictionaries.

        Returns:
            List of {depth: float, values: {curve: value, ...}}
        """
        data = []

        # Get depth curve (usually first curve)
        depth_curve = self.las.curves[0].mnemonic
        depths = self.las[depth_curve]

        # Get all curve names except depth
        curve_names = [c.mnemonic for c in self.las.curves]

        # Build data points
        for i, depth in enumerate(depths):
            values = {}
            for curve_name in curve_names:
                try:
                    value = float(self.las[curve_name][i])
                    # Convert NaN to null_value (JSON doesn't support NaN)
                    if math.isnan(value):
                        null_value = float(self.well_info.get("NULL", -9999.0))
                        values[curve_name] = null_value
                    else:
                        values[curve_name] = value
                except (ValueError, TypeError, IndexError):
                    # Handle missing values
                    null_value = float(self.well_info.get("NULL", -9999.0))
                    values[curve_name] = null_value

            # Handle NaN depth values too
            depth_value = float(depth)
            if math.isnan(depth_value):
                continue  # Skip this data point if depth is NaN

            data.append({
                "depth": depth_value,
                "values": values
            })

        return data

    @property
    def start_depth(self) -> float:
        """Start depth from well header."""
        return float(self.well_info.get("STRT", 0.0))

    @property
    def stop_depth(self) -> float:
        """Stop depth from well header."""
        return float(self.well_info.get("STOP", 0.0))

    @property
    def step(self) -> float:
        """Depth step from well header."""
        return float(self.well_info.get("STEP", 1.0))

    @property
    def null_value(self) -> float:
        """Null value indicator from well header."""
        return float(self.well_info.get("NULL", -9999.0))

    @property
    def well_name(self) -> str:
        """Well name from well header."""
        return str(self.well_info.get("WELL", "Unknown"))

    @property
    def company(self) -> str:
        """Company name from well header."""
        return str(self.well_info.get("COMP", "Unknown"))

    @property
    def field(self) -> str:
        """Field name from well header."""
        return str(self.well_info.get("FLD", "Unknown"))

    @property
    def location(self) -> str:
        """Location from well header."""
        return str(self.well_info.get("LOC", "Unknown"))

    @property
    def country(self) -> str:
        """Country from well header."""
        return str(self.well_info.get("CTRY", "Unknown"))


class LASParser:
    """
    LAS file parser using lasio library.

    Usage:
        parser = LASParser()
        parsed = parser.parse(file_content)
        print(parsed.well_name, parsed.start_depth)
    """

    @staticmethod
    def parse(file_content: str) -> ParsedLAS:
        """
        Parse LAS file content.

        Args:
            file_content: String content of LAS file

        Returns:
            ParsedLAS object with structured data

        Raises:
            LASParseError: If parsing fails
        """
        try:
            # Use lasio to parse
            las = lasio.read(StringIO(file_content))
            return ParsedLAS(las)
        except Exception as e:
            raise LASParseError(f"Failed to parse LAS file: {str(e)}")

    @staticmethod
    def parse_file(file_path: str) -> ParsedLAS:
        """
        Parse LAS file from disk.

        Args:
            file_path: Path to LAS file

        Returns:
            ParsedLAS object

        Raises:
            LASParseError: If parsing fails
        """
        try:
            las = lasio.read(file_path)
            return ParsedLAS(las)
        except Exception as e:
            raise LASParseError(f"Failed to parse LAS file: {str(e)}")