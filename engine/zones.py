from pathlib import Path

from config import ZONE_CONFIG_PATH

_FALLBACK = {
    "default": {"name": "Construction Zone", "helmet": True, "vest": True}
}


def load_zones() -> dict:
    try:
        import yaml
        with open(ZONE_CONFIG_PATH, "r") as fh:
            cfg = yaml.safe_load(fh)
        return cfg.get("zones", _FALLBACK)
    except Exception as exc:
        print(f"[WARN] Could not load zones.yaml ({exc}), using defaults.")
        return _FALLBACK


def get_zone_requirements(zones: dict, zone_key: str) -> dict:
    zone = zones.get(zone_key) or zones.get("default") or list(_FALLBACK.values())[0]
    return {
        "key":    zone_key,
        "name":   zone.get("name", zone_key),
        "helmet": bool(zone.get("helmet", True)),
        "vest":   bool(zone.get("vest", True)),
    }
