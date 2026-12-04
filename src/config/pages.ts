/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "programm": {
    "slug": "programm",
    "shape": "list",
    "frame": {
      "link": {
        "name": "veranstaltung",
        "entity": "veranstaltungen",
        "labelField": "titel"
      }
    },
    "sources": [
      {
        "role": "directory",
        "entity": "veranstaltungen",
        "columns": [
          "titel",
          "sparte",
          "datum",
          "veranstaltungsort",
          "beschreibung"
        ],
        "title": "titel",
        "filterable": [],
        "searchable": [],
        "geo": null,
        "linked": true
      },
      {
        "role": "display",
        "entity": "programmpunkte",
        "columns": [
          "veranstaltung",
          "beginn",
          "programmtitel",
          "ortsname",
          "programmbeschreibung"
        ],
        "title": "programmtitel",
        "sort": "beginn",
        "refs": {
          "veranstaltung": {
            "entity": "veranstaltungen",
            "title": "titel"
          }
        },
        "per": "veranstaltung"
      }
    ],
    "creates": [],
    "selections": [],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "programmpunkte": [
        "veranstaltung"
      ]
    }
  },
  "anmeldung": {
    "slug": "anmeldung",
    "shape": "entry",
    "frame": {
      "link": {
        "name": "veranstaltung",
        "entity": "veranstaltungen",
        "labelField": "titel"
      }
    },
    "sources": [
      {
        "role": "subject",
        "entity": "veranstaltungen",
        "parentRef": null,
        "mode": "all",
        "conditions": [],
        "maxRecords": null,
        "title": "titel",
        "body": [
          "sparte",
          "datum",
          "veranstaltungsort",
          "beschreibung",
          "max_plaetze"
        ],
        "scopedByDoor": false,
        "self": true
      },
      {
        "role": "display",
        "entity": "programmpunkte",
        "columns": [
          "veranstaltung",
          "beginn",
          "programmtitel",
          "ortsname",
          "programmbeschreibung"
        ],
        "title": "programmtitel",
        "sort": "beginn",
        "refs": {
          "veranstaltung": {
            "entity": "veranstaltungen",
            "title": "titel"
          }
        },
        "per": "veranstaltung"
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "anmeldungen",
        "fields": [
          {
            "key": "vorname",
            "required": true
          },
          {
            "key": "nachname",
            "required": true
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "anzahl_personen",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": {
          "field": "veranstaltung",
          "preset": true
        },
        "shownRef": "veranstaltung"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "veranstaltung",
        "source": "veranstaltungen"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "veranstaltungen": [
        "max_plaetze"
      ],
      "programmpunkte": [
        "veranstaltung"
      ]
    },
    "choices": [
      {
        "id": "stock-sufficient-anmeldung-seite",
        "on": {
          "part": "main",
          "field": "veranstaltung"
        },
        "source": {
          "kind": "shown"
        },
        "taken": {
          "entity": "anmeldungen",
          "per": "veranstaltung",
          "keys": [],
          "free": null,
          "skip": null
        },
        "max": {
          "each": null,
          "stock": {
            "field": "max_plaetze",
            "mode": "count",
            "quantity": "anzahl_personen",
            "waitlist": null
          },
          "perSend": null
        }
      }
    ]
  }
};
