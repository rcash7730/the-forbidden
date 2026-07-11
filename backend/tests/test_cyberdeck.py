"""CyberDeck backend API tests."""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://cyber-learn-43.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    # Reset progress before tests
    sess.post(f"{API}/progress/reset", timeout=15)
    return sess


def test_root(s):
    r = s.get(f"{API}/", timeout=15)
    assert r.status_code == 200
    assert "CyberDeck" in r.json()["message"]


def test_stats_counts(s):
    r = s.get(f"{API}/stats", timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["tools"] == 12
    assert d["library"] == 7
    assert d["commands"] == 20
    assert d["scenarios"] == 6
    assert "progress" in d


def test_tools_list_and_filters(s):
    r = s.get(f"{API}/tools", timeout=15)
    assert r.status_code == 200
    assert len(r.json()) == 12
    r2 = s.get(f"{API}/tools", params={"category": "Recon"}, timeout=15)
    assert r2.status_code == 200
    assert all(t["category"] == "Recon" for t in r2.json())
    r3 = s.get(f"{API}/tools", params={"q": "nmap"}, timeout=15)
    assert r3.status_code == 200
    assert any(t["slug"] == "nmap" for t in r3.json())


def test_tool_detail_nmap(s):
    r = s.get(f"{API}/tools/nmap", timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["slug"] == "nmap"
    assert "install" in d and d["install"]
    assert isinstance(d["commands"], list) and len(d["commands"]) >= 1
    assert isinstance(d["tips"], list)


def test_library_list_and_detail(s):
    r = s.get(f"{API}/library", timeout=15)
    assert r.status_code == 200
    assert len(r.json()) == 7
    r2 = s.get(f"{API}/library/recon-methodology", timeout=15)
    assert r2.status_code == 200
    assert r2.json()["slug"] == "recon-methodology"


def test_commands_search_filter(s):
    r = s.get(f"{API}/commands", timeout=15)
    assert r.status_code == 200
    assert len(r.json()) == 20
    r2 = s.get(f"{API}/commands", params={"q": "nmap"}, timeout=15)
    assert r2.status_code == 200
    assert len(r2.json()) >= 1
    r3 = s.get(f"{API}/commands", params={"category": "Linux"}, timeout=15)
    assert r3.status_code == 200
    assert all(c["category"] == "Linux" for c in r3.json())


def test_scenarios(s):
    r = s.get(f"{API}/scenarios", timeout=15)
    assert r.status_code == 200
    assert len(r.json()) == 6
    r2 = s.get(f"{API}/scenarios/recon-basics", timeout=15)
    assert r2.status_code == 200
    assert r2.json()["slug"] == "recon-basics"


def test_progress_award_and_no_double_count(s):
    # Reset first
    s.post(f"{API}/progress/reset", timeout=15)
    payload = {"scenario_slug": "recon-basics", "completed": True, "xp_earned": 100}
    r = s.post(f"{API}/progress", json=payload, timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["total_xp"] == 100
    assert "recon-basics" in d["completed_scenarios"]
    assert any(a["key"] == "first_blood" for a in d["achievements"])
    assert d["level"] == 1

    # Duplicate should not double-count
    r2 = s.post(f"{API}/progress", json=payload, timeout=15)
    assert r2.status_code == 200
    assert r2.json()["total_xp"] == 100

    # Verify persistence
    r3 = s.get(f"{API}/progress", timeout=15)
    assert r3.json()["total_xp"] == 100


def test_progress_reset(s):
    s.post(f"{API}/progress", json={"scenario_slug": "port-scan-triage", "xp_earned": 150}, timeout=15)
    r = s.post(f"{API}/progress/reset", timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["total_xp"] == 0
    assert d["achievements"] == []
    assert d["completed_scenarios"] == []


def test_backup_and_restore_roundtrip(s):
    r = s.get(f"{API}/backup", timeout=20)
    assert r.status_code == 200
    b = r.json()
    for k in ("tools", "library", "commands", "scenarios"):
        assert k in b and len(b[k]) > 0
    rr = s.post(f"{API}/restore", json=b, timeout=30)
    assert rr.status_code == 200
    # Verify counts still intact
    stats = s.get(f"{API}/stats", timeout=15).json()
    assert stats["tools"] == 12 and stats["library"] == 7 and stats["scenarios"] == 6


def test_generate_rejects_missing_key(s):
    r = s.post(f"{API}/generate", json={"api_key": "", "prompt": "test"}, timeout=15)
    assert r.status_code == 400
    assert "key" in r.json()["detail"].lower()


def test_generate_rejects_short_key(s):
    r = s.post(f"{API}/generate", json={"api_key": "abc", "prompt": "test"}, timeout=15)
    assert r.status_code == 400
