"""Make F13's SVG addressable from the page.

F13 wraps every shape in `<g id="component-N" data-component-id="N">` and names it with a
comment (`<!--lung-->`). We copy that name onto the group as `data-part`, prefix ids so several
drawings can live on one page, and drop the fixed size so the drawing scales with its container.
"""

import re

_COMPONENT = re.compile(r'<g id="component-(\d+)" data-component-id="\d+">(<g[^>]*>)<!--(.*?)-->')


def tag_parts(svg: str, prefix: str) -> str:
    def name(m: re.Match) -> str:
        part = m.group(3).strip().lower().replace('"', "")
        return f'<g id="{prefix}-c{m.group(1)}" data-part="{part}">{m.group(2)}'

    svg = _COMPONENT.sub(name, svg)
    svg = re.sub(r'<!--.*?-->', "", svg, flags=re.S)
    # Size comes from the container; keep the viewBox.
    svg = re.sub(r'(<svg[^>]*?)\s(width|height)="[^"]*"', r"\1", svg, count=1)
    svg = re.sub(r'(<svg[^>]*?)\s(width|height)="[^"]*"', r"\1", svg, count=1)
    return svg


def parts(svg: str) -> list[str]:
    return sorted(set(re.findall(r'data-part="([^"]+)"', svg)))
