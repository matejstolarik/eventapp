"""Dispatcher for HTML adapters.  Routes to the correct venue-specific module."""

import logging

from pipeline.adapters import (html_akropolis, html_archa, html_elmagico, html_epic, html_fortuna,
                               html_forum_karlin, html_futurum, html_jazzrepublic, html_kampus,
                               html_karlovylazne, html_kcp, html_lucerna, html_nod, html_o2,
                               html_oxclub, html_roxy, html_rubin, html_sasazu,
                               html_studiohrdinu, html_venuse, html_x10)

log = logging.getLogger(__name__)

_STRATEGIES = {
    "akropolis": html_akropolis,
    "archa": html_archa,
    "elmagico": html_elmagico,
    "epic": html_epic,
    "fortuna": html_fortuna,
    "forum_karlin": html_forum_karlin,
    "futurum": html_futurum,
    "jazzrepublic": html_jazzrepublic,
    "kampus": html_kampus,
    "karlovylazne": html_karlovylazne,
    "kcp": html_kcp,
    "lucerna": html_lucerna,
    "o2": html_o2,
    "oxclub": html_oxclub,
    "roxy": html_roxy,
    "nod": html_nod,
    "rubin": html_rubin,
    "sasazu": html_sasazu,
    "studiohrdinu": html_studiohrdinu,
    "venuse": html_venuse,
    "x10": html_x10,
}


def fetch(venue: dict, source_config: dict) -> list:
    strategy = source_config.get("strategy")
    module = _STRATEGIES.get(strategy)
    if module is None:
        log.warning("%s [html]: unknown strategy '%s'", venue["id"], strategy)
        return []
    return module.fetch(venue, source_config)
