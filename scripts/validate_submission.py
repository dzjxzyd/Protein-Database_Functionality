#!/usr/bin/env python3
"""Check a data submission for PDF · Protein Database of Functionality.

The submission is the JSON produced with contribute/PROMPT.md (see contribute/example_submission.json).
It can come from a file, from standard input, or from the body of a GitHub issue created with the
"Data submission" form (.github/ISSUE_TEMPLATE/data_submission.yml).

    python scripts/validate_submission.py my_data.json
    python scripts/validate_submission.py --issue-body-env ISSUE_BODY --markdown     # used by the GitHub Action

Exit code 0 = no errors (warnings allowed), 1 = errors, 2 = no JSON found.
Only the standard library is used. The text is never executed; it is only parsed as JSON.
"""
import argparse
import json
import os
import re
import sys

PROPS = ['solubility', 'emulsifying', 'foaming', 'gelling', 'water_holding', 'oil_holding', 'particle_size',
         'zeta_potential', 'pdi', 'sulfhydryl', 'disulfide', 'surface_hydrophobicity', 'turbidity',
         'degree_of_hydrolysis', 'free_amino', 'encapsulation', 'antioxidant']
UNITLESS = {'pdi'}
SOURCE_TYPES = {'published', 'preprint', 'thesis', 'unpublished'}
ORIGINS = {'table', 'text', 'figure_estimate', 'raw_data'}
NUM_FIELDS = ['temperature_c', 'time_min', 'ph', 'pressure_mpa', 'power_w', 'frequency_khz']
FORM_JSON = 'Submission data (JSON)'


def form_section(body, label):
    """Text under '### <label>' in an issue created from an issue form."""
    m = re.search(r'^###\s*' + re.escape(label) + r'\s*$(.*?)(?=^###\s|\Z)', body, re.M | re.S)
    return m.group(1).strip() if m else ''


def extract_json(text):
    blocks = re.findall(r'```(?:json)?\s*\n(.*?)```', text, re.S)
    for cand in blocks + [text]:
        cand = cand.strip()
        if not cand:
            continue
        try:
            return json.loads(cand)
        except ValueError:
            m = re.search(r'\{.*\}', cand, re.S)
            if m:
                try:
                    return json.loads(m.group(0))
                except ValueError:
                    pass
    return None


def is_num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def blank(x):
    return x is None or (isinstance(x, str) and not x.strip())


def check(sub):
    err, warn = [], []
    if not isinstance(sub, dict):
        return ['The submission must be a JSON object with "contributor", "source", "samples" and "values".'], warn
    c = sub.get('contributor') or {}
    if blank(c.get('name')):
        err.append('`contributor.name` is empty (this is the name shown in the contributor list).')
    if blank(c.get('affiliation')):
        warn.append('`contributor.affiliation` is empty.')
    s = sub.get('source') or {}
    if s.get('type') not in SOURCE_TYPES:
        err.append('`source.type` must be one of: %s.' % ', '.join(sorted(SOURCE_TYPES)))
    if s.get('type') in ('published', 'preprint') and blank(s.get('doi')):
        warn.append('`source.doi` is empty for a %s source.' % s.get('type'))
    if blank(s.get('doi')) and blank(s.get('citation')) and blank(s.get('note')):
        err.append('`source` needs a DOI, a citation or a short note on where the data come from.')
    if 'example only' in str(s.get('note') or '').lower():
        err.append('This is the format example from contribute/example_submission.json, not real data.')

    samples = sub.get('samples')
    values = sub.get('values')
    if not isinstance(samples, list) or not samples:
        err.append('`samples` must be a non-empty list.')
        samples = []
    if not isinstance(values, list) or not values:
        err.append('`values` must be a non-empty list.')
        values = []
    ids = {}
    for i, x in enumerate(samples, 1):
        if not isinstance(x, dict):
            err.append('samples[%d] is not an object.' % i)
            continue
        sid = x.get('sample_id')
        if blank(sid):
            err.append('samples[%d] has no `sample_id`.' % i)
            continue
        if sid in ids:
            err.append('`sample_id` "%s" is used twice.' % sid)
        ids[sid] = x
        if blank(x.get('name')):
            warn.append('Sample %s has no `name`.' % sid)
        if blank(x.get('protein_source')):
            err.append('Sample %s has no `protein_source` (e.g. soybean, whey, pea).' % sid)
        for k, t in enumerate(x.get('treatments') or [], 1):
            if not isinstance(t, dict) or blank(t.get('method')):
                err.append('Sample %s, treatment step %d has no `method`.' % (sid, k))
                continue
            for f in NUM_FIELDS:
                if not blank(t.get(f)) and not is_num(t.get(f)):
                    warn.append('Sample %s, step %d: `%s` should be a number (got %r); put text in `other`.' % (sid, k, f, t.get(f)))
    for sid, x in ids.items():
        ref = x.get('reference_sample_id')
        if not blank(ref) and ref not in ids:
            err.append('Sample %s: `reference_sample_id` "%s" is not one of the samples.' % (sid, ref))
    for i, v in enumerate(values, 1):
        if not isinstance(v, dict):
            err.append('values[%d] is not an object.' % i)
            continue
        tag = 'values[%d]' % i
        if v.get('sample_id') not in ids:
            err.append('%s: `sample_id` "%s" is not one of the samples.' % (tag, v.get('sample_id')))
        if v.get('property') not in PROPS:
            err.append('%s: `property` "%s" is not one of the 17 codes (%s).' % (tag, v.get('property'), ', '.join(PROPS)))
        if not is_num(v.get('value')):
            err.append('%s: `value` must be a number (got %r).' % (tag, v.get('value')))
        if not blank(v.get('sd')) and not is_num(v.get('sd')):
            err.append('%s: `sd` must be a number or empty (got %r).' % (tag, v.get('sd')))
        if blank(v.get('unit')) and v.get('property') not in UNITLESS:
            warn.append('%s: `unit` is empty.' % tag)
        if blank(v.get('test_method')):
            warn.append('%s: `test_method` is empty.' % tag)
        if v.get('origin') not in ORIGINS:
            err.append('%s: `origin` must be one of: %s.' % (tag, ', '.join(sorted(ORIGINS))))
        if blank(v.get('where')):
            warn.append('%s: `where` is empty (Table / Figure / text / raw data).' % tag)
    return err, warn


def preview(sub, n=12):
    ids = {x.get('sample_id'): x for x in sub.get('samples') or [] if isinstance(x, dict)}
    rows = ['| sample | property | value ± SD | unit | where |', '|---|---|---|---|---|']
    for v in (sub.get('values') or [])[:n]:
        if not isinstance(v, dict):
            continue
        name = (ids.get(v.get('sample_id')) or {}).get('name') or v.get('sample_id')
        sd = '' if blank(v.get('sd')) else ' ± %s' % v.get('sd')
        cell = lambda x: str(x if x is not None else '').replace('|', '/').replace('\n', ' ')[:60]
        rows.append('| %s | %s | %s%s | %s | %s |' % (cell(name), cell(v.get('property')), cell(v.get('value')), sd,
                                                     cell(v.get('unit')), cell(v.get('where'))))
    return '\n'.join(rows)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('file', nargs='?', help='submission JSON (default: standard input)')
    ap.add_argument('--issue-body-env', help='read a GitHub issue body from this environment variable')
    ap.add_argument('--markdown', action='store_true', help='write a Markdown report (for an issue comment)')
    a = ap.parse_args()
    if a.issue_body_env:
        body = os.environ.get(a.issue_body_env, '')
        text = form_section(body, FORM_JSON) or body
    elif a.file:
        with open(a.file, encoding='utf-8-sig') as fh:
            text = fh.read()
    else:
        text = sys.stdin.read()
    sub = extract_json(text)
    if sub is None:
        msg = ('No valid JSON was found. Paste the whole ```json block produced with the prompt on the '
               '[Contribute page](https://dzjxzyd.github.io/Protein-Database_Functionality/#/contribute) '
               'into "Submission data (JSON)".')
        print(('### Format check: not passed\n\n' + msg) if a.markdown else msg)
        return 2
    err, warn = check(sub)
    ns, nv = len(sub.get('samples') or []), len(sub.get('values') or [])
    if a.markdown:
        out = ['### Format check: %s' % ('passed' if not err else 'not passed'), '',
               '%d samples, %d values.' % (ns, nv), '']
        if err:
            out += ['**Errors (please fix, then edit this issue — the check runs again):**', ''] + ['- ' + e for e in err] + ['']
        if warn:
            out += ['**Warnings (fine if the article does not report it):**', ''] + ['- ' + w for w in warn[:40]]
            if len(warn) > 40:
                out.append('- … and %d more' % (len(warn) - 40))
            out.append('')
        if not err:
            out += ['Preview of the first values:', '', preview(sub), '',
                    'The maintainers will now review the values against the source and add them to the next release. Thank you!']
        print('\n'.join(out))
    else:
        print('%d samples, %d values; %d errors, %d warnings' % (ns, nv, len(err), len(warn)))
        for e in err:
            print('ERROR  ' + e)
        for w in warn:
            print('warn   ' + w)
    return 1 if err else 0


if __name__ == '__main__':
    sys.exit(main())
