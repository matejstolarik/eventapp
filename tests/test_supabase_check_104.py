from pipeline import supabase_check as sc


class FakeIssues:
    def __init__(self, open_=()):
        self.open_ = list(open_)
        self.created, self.closed = [], []

    def open_issues(self, label):
        return self.open_

    def create(self, title, body, label):
        self.created.append((title, body))
        return {"number": 1}

    def comment(self, number, body):
        pass

    def close(self, number, comment=None):
        self.closed.append(number)


def test_missing_config_is_error():
    assert sc.check("", "") is not None


def test_bad_url_raises_alert():
    err = sc.check("https://invalid-ref-task104.invalid", "x")
    assert err is not None
    found = sc.compute(err, None)
    issues = FakeIssues()
    sc.alerts.sync(found, {sc.KEY}, issues, "2026-12-25")
    assert len(issues.created) == 1
    assert "<!-- alert-key: supabase:check -->" in issues.created[0][1]


def test_ok_closes_open_alert():
    issues = FakeIssues([{"number": 7, "body": "x <!-- alert-key: supabase:check -->"}])
    sc.alerts.sync(sc.compute(None, None), {sc.KEY}, issues, "2026-12-25")
    assert issues.closed == [7]
