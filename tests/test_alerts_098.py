"""Task 098: alert when site/img holds more than 5 empty (0-byte) files."""
from pipeline import alerts


def _make(tmp_path, empty: int, full: int = 2):
    d = tmp_path / "img" / "events"
    d.mkdir(parents=True)
    for i in range(empty):
        (d / f"e{i}.jpg").write_bytes(b"")
    for i in range(full):
        (d / f"f{i}.jpg").write_bytes(b"x")
    return tmp_path / "img"


def test_count_empty_images(tmp_path):
    assert alerts.count_empty_images(_make(tmp_path, 3)) == 3
    assert alerts.count_empty_images(tmp_path / "missing") is None


def test_empty_image_alert_threshold():
    assert alerts.empty_image_alerts(5) == []
    assert alerts.empty_image_alerts(None) == []
    [a] = alerts.empty_image_alerts(6)
    assert a["key"] == "empty-images"


def test_compute_daily_opens_and_closes(tmp_path):
    latest = None
    found, scope = alerts.compute("daily", "success", latest, [], set(), empty_images=272)
    assert any(a["key"] == "empty-images" for a in found)
    found, scope = alerts.compute("daily", "success", latest, [], set(), empty_images=0)
    assert not any(a["key"] == "empty-images" for a in found)
    assert "empty-images" in scope
    found, scope = alerts.compute("deploy-app", "success", None, [], set(), empty_images=272)
    assert not any(a["key"] == "empty-images" for a in found)
