"""Client for forwarding scored events to Team 3 (Risk Decision Agent)."""

from __future__ import annotations

import logging
from typing import Any, Dict

logger = logging.getLogger('behavior_agent')


class RiskDecisionClient:
    """Sends AnomalyResults to Team 3's Risk Decision Agent."""

    def __init__(self, base_url: str = 'http://127.0.0.1:8000/api/v1/risk-decision'):
        self.base_url = base_url.rstrip('/')

    def forward_anomaly(self, anomaly_result: Dict[str, Any]) -> Dict[str, Any]:
        """POST an AnomalyResult to Team 3's analyze endpoint."""
        try:
            import httpx
            payload = {
                'event_id':       anomaly_result.get('event_id', ''),
                'user_id':        anomaly_result.get('user_id', ''),
                'timestamp':      anomaly_result.get('timestamp', ''),
                'score':          anomaly_result.get('combined_score', 0.0),
                'combined_score': anomaly_result.get('combined_score', 0.0),
                'if_score':       anomaly_result.get('if_score'),
                'triggered_rules':anomaly_result.get('triggered_rules', []),
                'confidence':     anomaly_result.get('confidence', 'medium'),
                'cold_start':     anomaly_result.get('cold_start', False),
                'simulated':      anomaly_result.get('simulated', False),
                'monitor':        'A',
            }
            with httpx.Client(timeout=90.0) as client:  # Team 3 LLM call can take 30-60s
                resp = client.post(f'{self.base_url}/analyze/', json=payload)
                resp.raise_for_status()
                return {'ok': True, 'decision': resp.json()}
        except Exception as e:
            logger.warning(f'RiskDecisionClient.forward_anomaly failed: {e}')
            return {'ok': False, 'error': str(e)}
