"""Make F13's SVG addressable from the page, and safe to put into it.

F13 wraps every shape in `<g id="component-N" data-component-id="N">` and names it with a
comment (`<!--lung-->`). We copy that name onto the group as `data-part`, prefix ids so several
drawings can live on one page, and drop the fixed size so the drawing scales with its container.

The SVG comes from a third-party model and ends up in the page, so it is rebuilt from an allow-list:
only shape elements and presentation attributes survive. No scripts, event handlers, links or foreign content.
"""

import re
import xml.etree.ElementTree as ET

from defusedxml.ElementTree import fromstring

SVG = "http://www.w3.org/2000/svg"
_COMPONENT = re.compile(r'<g id="component-(\d+)" data-component-id="\d+">(<g[^>]*>)<!--(.*?)-->')
TAGS = {"svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon"}
ATTRS = {
    "id", "data-part", "viewBox", "preserveAspectRatio", "version",
    "d", "points", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "width", "height",
    "fill", "fill-rule", "fill-opacity", "clip-rule", "opacity",
    "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "stroke-opacity", "transform",
}
_SAFE_VALUE = re.compile(r"^[\w\s#.,%()+\-:/]*$")

ET.register_namespace("", SVG)


def _clean(el: ET.Element) -> ET.Element | None:
    tag = el.tag.split("}")[-1]
    if tag not in TAGS:
        return None
    out = ET.Element(f"{{{SVG}}}{tag}")
    for name, value in el.attrib.items():
        if name in ATTRS and "url(" not in value and _SAFE_VALUE.match(value):
            out.set(name, value)
    for child in el:
        if (kept := _clean(child)) is not None:
            out.append(kept)
    return out


def sanitize(svg: str) -> str:
    root = _clean(fromstring(svg))
    if root is None:
        raise ValueError("Not an SVG drawing.")
    return ET.tostring(root, encoding="unicode")


def tag_parts(svg: str, prefix: str) -> str:
    def name(m: re.Match) -> str:
        part = re.sub(r"[^\w\s-]", "", m.group(3).strip().lower())
        return f'<g id="{prefix}-c{m.group(1)}" data-part="{part}">{m.group(2)}'

    svg = _COMPONENT.sub(name, svg)
    svg = re.sub(r'<!--.*?-->', "", svg, flags=re.S)
    # Size comes from the container; keep the viewBox.
    svg = re.sub(r'(<svg[^>]*?)\s(width|height)="[^"]*"', r"\1", svg, count=1)
    svg = re.sub(r'(<svg[^>]*?)\s(width|height)="[^"]*"', r"\1", svg, count=1)
    return sanitize(svg)


def parts(svg: str) -> list[str]:
    return sorted(set(re.findall(r'data-part="([^"]+)"', svg)))
