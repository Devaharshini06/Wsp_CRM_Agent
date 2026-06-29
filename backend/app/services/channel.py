from abc import ABC, abstractmethod
from typing import Optional, List, Dict, Any

class IChannelProvider(ABC):
    """
    Abstract Interface for WhatsApp Messaging Channel Providers.
    Ensures decoupled messaging layer separate from core customer models.
    """
    @abstractmethod
    def send_text_message(self, phone: str, content: str) -> Dict[str, Any]:
        """Send custom raw text message."""
        pass

    @abstractmethod
    def send_template_message(self, phone: str, template_id: str, variables: List[str]) -> Dict[str, Any]:
        """Send official pre-approved MSG91/Meta transaction utility templates."""
        pass

    @abstractmethod
    def send_interactive_menu(self, phone: str, heading: str, options: List[Dict[str, str]]) -> Dict[str, Any]:
        """Send structured button options list dynamic message."""
        pass


class MockChannelProvider(IChannelProvider):
    """
    Mock Integration Adapter validating schema logic and callback hooks
    before production environment deployment.
    """
    def __init__(self):
        self.outbound_logs: List[Dict[str, Any]] = []

    def send_text_message(self, phone: str, content: str) -> Dict[str, Any]:
        log_entry = {
            "provider": "mock_channel",
            "type": "text",
            "recipient": phone,
            "content": content,
            "status": "success",
            "message_id": f"msg-mock-txt-{uuid_short()}"
        }
        self.outbound_logs.append(log_entry)
        print(f"[MOCK PROVIDER DISPATCH] Text sent to {phone}: '{content[:40]}...' | MessageID: {log_entry['message_id']}")
        return log_entry

    def send_template_message(self, phone: str, template_id: str, variables: List[str]) -> Dict[str, Any]:
        log_entry = {
            "provider": "mock_channel",
            "type": "template",
            "recipient": phone,
            "template_id": template_id,
            "variables": variables,
            "status": "success",
            "message_id": f"msg-mock-tpl-{uuid_short()}"
        }
        self.outbound_logs.append(log_entry)
        print(f"[MOCK PROVIDER DISPATCH] Template '{template_id}' sent to {phone} with vars: {variables}")
        return log_entry

    def send_interactive_menu(self, phone: str, heading: str, options: List[Dict[str, str]]) -> Dict[str, Any]:
        log_entry = {
            "provider": "mock_channel",
            "type": "interactive_menu",
            "recipient": phone,
            "heading": heading,
            "options": options,
            "status": "success",
            "message_id": f"msg-mock-menu-{uuid_short()}"
        }
        self.outbound_logs.append(log_entry)
        print(f"[MOCK PROVIDER DISPATCH] Button menu sent to {phone} | Title: '{heading}' | Buttons: {[o.get('label') for o in options]}")
        return log_entry


def uuid_short() -> str:
    import uuid
    return str(uuid.uuid4()).split('-')[0]


# Singleton Provider Instantiation Reference
# In production, this can be dynamically replaced with an authentic Msg91ChannelProvider using process configuration params
_channel_provider: IChannelProvider = MockChannelProvider()

def get_channel_provider() -> IChannelProvider:
    return _channel_provider

def set_channel_provider(provider: IChannelProvider):
    global _channel_provider
    _channel_provider = provider
