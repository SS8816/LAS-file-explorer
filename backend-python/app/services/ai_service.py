"""
Multi-provider AI service supporting Claude, OpenAI, and Gemini.

This service provides a unified interface for AI interpretation,
allowing easy switching between providers via configuration.
"""
import logging
from typing import List, Dict, Any, Optional
from abc import ABC, abstractmethod

from anthropic import Anthropic
from openai import OpenAI
import google.generativeai as genai

from app.config import settings, AIProvider

logger = logging.getLogger(__name__)


class AIServiceError(Exception):
    """Raised when AI service operations fail."""
    pass


class BaseAIProvider(ABC):
    """Abstract base class for AI providers."""

    @abstractmethod
    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """Generate response from AI model."""
        pass

    @abstractmethod
    def chat(
        self,
        message: str,
        system_prompt: str,
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """Generate chat response with conversation history."""
        pass


class ClaudeProvider(BaseAIProvider):
    """Anthropic Claude AI provider."""

    def __init__(self, api_key: str):
        self.client = Anthropic(api_key=api_key)
        self.model = "claude-3-5-sonnet-20241022"

    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """Generate response using Claude."""
        try:
            messages = [{"role": "user", "content": prompt}]

            kwargs = {
                "model": self.model,
                "max_tokens": 2048,
                "messages": messages
            }

            if system_prompt:
                kwargs["system"] = system_prompt

            response = self.client.messages.create(**kwargs)

            # Extract text from response
            text_content = next(
                (block.text for block in response.content if block.type == "text"),
                ""
            )
            return text_content

        except Exception as e:
            logger.error(f"Claude API error: {e}")
            raise AIServiceError(f"Claude generation failed: {str(e)}")

    def chat(
        self,
        message: str,
        system_prompt: str,
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """Chat with Claude."""
        try:
            # Build message list
            messages = []
            if conversation_history:
                messages.extend(conversation_history)
            messages.append({"role": "user", "content": message})

            response = self.client.messages.create(
                model=self.model,
                max_tokens=1024,
                system=system_prompt,
                messages=messages
            )

            text_content = next(
                (block.text for block in response.content if block.type == "text"),
                ""
            )
            return text_content

        except Exception as e:
            logger.error(f"Claude chat error: {e}")
            raise AIServiceError(f"Claude chat failed: {str(e)}")


class OpenAIProvider(BaseAIProvider):
    """OpenAI GPT provider."""

    def __init__(self, api_key: str):
        self.client = OpenAI(api_key=api_key)
        self.model = "gpt-4o"  # or "gpt-4-turbo"

    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """Generate response using OpenAI."""
        try:
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            response = self.client.chat.completions.create(
                model=self.model,
                max_tokens=2048,
                messages=messages
            )

            return response.choices[0].message.content or ""

        except Exception as e:
            logger.error(f"OpenAI API error: {e}")
            raise AIServiceError(f"OpenAI generation failed: {str(e)}")

    def chat(
        self,
        message: str,
        system_prompt: str,
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """Chat with OpenAI."""
        try:
            messages = [{"role": "system", "content": system_prompt}]

            if conversation_history:
                messages.extend(conversation_history)

            messages.append({"role": "user", "content": message})

            response = self.client.chat.completions.create(
                model=self.model,
                max_tokens=1024,
                messages=messages
            )

            return response.choices[0].message.content or ""

        except Exception as e:
            logger.error(f"OpenAI chat error: {e}")
            raise AIServiceError(f"OpenAI chat failed: {str(e)}")


class GeminiProvider(BaseAIProvider):
    """Google Gemini AI provider."""

    def __init__(self, api_key: str):
        genai.configure(api_key=api_key)
        
        self.model = genai.GenerativeModel('gemini-2.5-flash')

    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """Generate response using Gemini."""
        try:
            # Combine system prompt and user prompt
            full_prompt = prompt
            if system_prompt:
                full_prompt = f"{system_prompt}\n\n{prompt}"

            response = self.model.generate_content(full_prompt)
            return response.text

        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            raise AIServiceError(f"Gemini generation failed: {str(e)}")

    def chat(
        self,
        message: str,
        system_prompt: str,
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """Chat with Gemini using native ChatSession."""
        try:
            # Build history in Gemini format: [{role, parts}]
            history = []
            # Prepend the system prompt as the first user turn so Gemini has context
            history.append({"role": "user", "parts": [system_prompt]})
            history.append({"role": "model", "parts": ["Understood. I will help you analyze the well data."]})

            if conversation_history:
                for msg in conversation_history:
                    role = "user" if msg["role"] == "user" else "model"
                    history.append({"role": role, "parts": [msg["content"]]})

            chat_session = self.model.start_chat(history=history)
            response = chat_session.send_message(message)
            return response.text

        except Exception as e:
            logger.error(f"Gemini chat error: {e}")
            raise AIServiceError(f"Gemini chat failed: {str(e)}")



class AIService:
    """
    Unified AI service with multi-provider support.

    Automatically uses the provider configured in settings.
    """

    def __init__(self):
        """Initialize AI service with configured provider."""
        self.provider = self._initialize_provider()
        self.provider_name = settings.ai_provider.value

    def _initialize_provider(self) -> BaseAIProvider:
        """Initialize the configured AI provider."""
        api_key = settings.get_ai_api_key()

        if settings.ai_provider == AIProvider.CLAUDE:
            logger.info("Initializing Claude provider")
            return ClaudeProvider(api_key)
        elif settings.ai_provider == AIProvider.OPENAI:
            logger.info("Initializing OpenAI provider")
            return OpenAIProvider(api_key)
        elif settings.ai_provider == AIProvider.GEMINI:
            logger.info("Initializing Gemini provider")
            return GeminiProvider(api_key)
        else:
            raise ValueError(f"Unknown AI provider: {settings.ai_provider}")

    def interpret_well_data(
        self,
        curves: List[str],
        depth_range: Dict[str, float],
        data_sample: List[Dict[str, Any]],
        statistics: Optional[Dict[str, Dict[str, float]]] = None,
        anomalies: Optional[Dict[str, List[Dict[str, Any]]]] = None,
        well_metadata: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Generate AI interpretation of well-log data.

        Args:
            curves: List of curve names
            depth_range: {start: float, end: float}
            data_sample: Sample data points (not full dataset!)
            statistics: Pre-calculated statistics from StatisticsService
            anomalies: Detected anomalies
            well_metadata: Well information

        Returns:
            AI-generated interpretation text
        """
        # Build comprehensive prompt
        prompt = self._build_interpretation_prompt(
            curves, depth_range, data_sample, statistics, anomalies, well_metadata
        )

        system_prompt = """You are an expert geoscience analyst specializing in well-log interpretation.
Provide comprehensive geological analysis based on the quantitative data provided."""

        return self.provider.generate(prompt, system_prompt)

    def chat_with_data(
        self,
        message: str,
        well_data_summary: Dict[str, Any],
        well_metadata: Optional[Dict[str, Any]] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """
        Chat about well data.

        Args:
            message: User question
            well_data_summary: Summary of well data (statistics, etc.)
            well_metadata: Well information
            conversation_history: Previous messages

        Returns:
            AI response
        """
        system_prompt = self._build_chat_system_prompt(well_data_summary, well_metadata)
        return self.provider.chat(message, system_prompt, conversation_history)

    def _build_interpretation_prompt(
        self,
        curves: List[str],
        depth_range: Dict[str, float],
        data_sample: List[Dict[str, Any]],
        statistics: Optional[Dict[str, Dict[str, float]]],
        anomalies: Optional[Dict[str, List[Dict[str, Any]]]],
        well_metadata: Optional[Dict[str, Any]]
    ) -> str:
        """Build detailed interpretation prompt."""
        prompt = "# Well-Log Analysis Request\n\n"

        # Well information (with safety check for dict type)
        if well_metadata and isinstance(well_metadata, dict):
            prompt += "## Well Information\n"
            for key, value in well_metadata.items():
                prompt += f"- {key}: {value}\n"
            prompt += "\n"

        # Analysis parameters
        prompt += f"## Analysis Parameters\n"
        prompt += f"- Curves: {', '.join(curves)}\n"
        prompt += f"- Depth Range: {depth_range['start']:.2f} to {depth_range['end']:.2f} feet\n\n"

        # Statistics (calculated server-side on FULL dataset)
        if statistics:
            prompt += "## Statistical Analysis (computed on full dataset)\n"
            for curve, stats in statistics.items():
                prompt += f"\n### {curve}\n"
                prompt += f"- Data Points: {stats['count']:,}\n"
                prompt += f"- Mean: {stats['mean']:.2f}\n"
                prompt += f"- Std Dev: {stats['std']:.2f}\n"
                prompt += f"- Range: {stats['min']:.2f} to {stats['max']:.2f}\n"
                prompt += f"- Median: {stats['median']:.2f}\n"
                prompt += f"- Q1/Q3: {stats['q1']:.2f} / {stats['q3']:.2f}\n"

        # Anomalies
        if anomalies:
            prompt += "\n## Anomaly Detection Results\n"
            for curve, anom_list in anomalies.items():
                prompt += f"\n### {curve}\n"
                prompt += f"- Anomalies Detected: {len(anom_list)}\n"
                if anom_list:
                    prompt += "- Notable depths: "
                    depths = [f"{a['depth']:.2f}" for a in anom_list[:5]]
                    prompt += ", ".join(depths)
                    if len(anom_list) > 5:
                        prompt += f" (and {len(anom_list) - 5} more)"
                    prompt += "\n"

        # Data sample
        prompt += "\n## Representative Data Sample\n"
        prompt += "```\n"
        prompt += "Depth\t" + "\t".join(curves) + "\n"
        for point in data_sample[:20]:  # First 20 points
            depth = point['depth']
            values = [f"{point['values'].get(c, 0):.2f}" for c in curves]
            prompt += f"{depth:.2f}\t" + "\t".join(values) + "\n"
        prompt += "```\n\n"

        # Request interpretation
        prompt += """## Please Provide:

1. **Overall Assessment**: General observations about the data quality and characteristics
2. **Trend Analysis**: Key trends observed in the curves
3. **Anomalies & Outliers**: Interpretation of detected anomalies and their significance
4. **Correlations**: Relationships between different curves
5. **Geological Interpretation**: What these measurements suggest about:
   - Formation types
   - Fluid content (gas, oil, water indicators)
   - Reservoir quality
6. **Recommendations**: Suggestions for further analysis or actions

Format your response with clear sections using markdown."""

        return prompt

    def _build_chat_system_prompt(
        self,
        well_data_summary: Dict[str, Any],
        well_metadata: Optional[Dict[str, Any]]
    ) -> str:
        """Build system prompt for chatbot with data context."""
        prompt = "You are a helpful well-log data analysis assistant.\n\n"

        # Well info (with safety check for dict type)
        if well_metadata and isinstance(well_metadata, dict):
            prompt += "## Well Information\n"
            for key, value in well_metadata.items():
                prompt += f"- {key}: {value}\n"
            prompt += "\n"

        # Data summary
        prompt += f"## Available Data\n"
        prompt += f"- Total Data Points: {well_data_summary.get('total_points', 0):,}\n"

        depth_range = well_data_summary.get('depth_range', {})
        prompt += f"- Depth Range: {depth_range.get('start', 0):.2f} to {depth_range.get('end', 0):.2f} feet\n\n"

        # Statistics (now includes ALL curves)
        stats = well_data_summary.get('statistics', {})
        if stats:
            prompt += "## Pre-calculated Statistics (All Curves)\n"
            prompt += f"Available curves: {len(stats)}\n\n"
            for curve, curve_stats in stats.items():
                prompt += f"{curve}:\n"
                prompt += f"  - Mean: {curve_stats.get('mean', 0):.2f}\n"
                prompt += f"  - Std Dev: {curve_stats.get('std', 0):.2f}\n"
                prompt += f"  - Range: {curve_stats.get('min', 0):.2f} to {curve_stats.get('max', 0):.2f}\n"
                prompt += f"  - Median: {curve_stats.get('median', 0):.2f}\n"
                prompt += f"  - Anomalies Detected: {curve_stats.get('anomaly_count', 0)}\n\n"

        prompt += "\n## Instructions\n"
        prompt += "Answer questions about this well data. Reference actual values when possible. "
        prompt += "Provide clear, concise responses with geological context when relevant."

        return prompt


# Lazy global instance — not initialized at import time to prevent startup crash
# when no AI API key is configured.
_ai_service_instance: Optional["AIService"] = None


def get_ai_service() -> "AIService":
    """Get or lazily initialize the AI service."""
    global _ai_service_instance
    if _ai_service_instance is None:
        _ai_service_instance = AIService()
    return _ai_service_instance


# Keep backward-compatible alias — but this is now None until first call.
ai_service = None  # Use get_ai_service() instead.