"""Web pages opened from a shared link: a recipe card and a friend invitation. No scripts, no tracking."""

import json
from html import escape
from pathlib import Path
from urllib.parse import quote, urlsplit

from fastapi.responses import HTMLResponse

from .models import Recipe

DISHES: dict[str, str] = json.loads((Path(__file__).parent / "dishes.json").read_text(encoding="utf-8"))
SITE = "https://nathanyap17.github.io/maks-buku/"
PACKAGE = "com.nathanyap.maksbuku"
CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

CSS = """
*{box-sizing:border-box}
body{margin:0;--ink:#182232;--a:#FBBF24;--b:#FDF0B8;color:var(--ink);font:1.125rem/1.6 "Atkinson Hyperlegible","PingFang SC","Noto Sans SC","Microsoft YaHei",Verdana,sans-serif;
 background:conic-gradient(var(--a) 25%,var(--b) 0 50%,var(--a) 0 75%,var(--b) 0) 0 0/64px 64px;padding:2.5rem 1rem 4rem}
.picnic{--a:#80E2AF;--b:#E6FAEF}
.night{--a:#182232;--b:#1F2C42}
.btn span{display:block}
main{position:relative;max-width:34rem;margin:5rem auto 0;background:#fff;border:2px solid var(--ink);border-radius:20px;box-shadow:0 8px 0 var(--ink);padding:6rem 1.5rem 2rem}
.night main{box-shadow:0 8px 0 #FBBF24}
.plate{position:absolute;top:-5rem;left:50%;width:10rem;height:10rem;margin-left:-5rem;border-radius:50%;background:var(--a);border:2px solid var(--ink);padding:1.25rem;animation:land .7s cubic-bezier(.3,1.5,.5,1) both}
.night .plate{background:#CBC3FA}
.plate svg{display:block;width:100%;height:100%;overflow:visible}
.plate.pic{padding:0;overflow:hidden}.plate img{display:block;width:100%;height:100%;object-fit:cover}
.steam path{fill:none;stroke:var(--ink);stroke-width:3;stroke-linecap:round;opacity:0;animation:steam 2.6s ease-in-out infinite}
.steam path:nth-child(2){animation-delay:.7s}.steam path:nth-child(3){animation-delay:1.3s}
h1{font-size:clamp(1.75rem,8vw,2.5rem);line-height:1.15;margin:0;text-align:center;text-wrap:balance;overflow-wrap:anywhere}
h2{font-size:1.375rem;margin:2rem 0 .5rem}
.from{text-align:center;margin:.5rem 0 0;color:#46566A}
.msg{margin:1.5rem 0 0;padding:1rem 1.25rem;background:#FDF0B8;border:2px solid var(--ink);border-radius:18px 18px 18px 4px;font-size:1.25rem;overflow-wrap:anywhere}
ul,ol{margin:0;padding:0;list-style:none}
li{overflow-wrap:anywhere}
label{display:flex;gap:.75rem;padding:.6rem 0;border-bottom:2px solid #DFF1FC;cursor:pointer}
input{flex:none;width:1.5rem;height:1.5rem;margin:.1rem 0 0;accent-color:#2F7A4A}
label:has(:checked){color:#46566A;text-decoration:line-through}
label b{margin-left:auto;text-align:right}
ol{counter-reset:n}
ol li{counter-increment:n;position:relative;padding:.5rem 0 .5rem 3.25rem;min-height:3.25rem}
ol li:before{content:counter(n);position:absolute;left:0;top:.4rem;width:2.25rem;height:2.25rem;border:2px solid var(--ink);border-radius:50%;background:#FBBF24;font-weight:700;display:grid;place-items:center}
.btn{display:block;text-align:center;margin-top:1rem;padding:.9rem 1rem;border:2px solid var(--ink);border-radius:14px;background:#FBBF24;box-shadow:0 4px 0 var(--ink);color:inherit;font-weight:700;font-size:1.25rem;text-decoration:none}
.btn:active{transform:translateY(4px);box-shadow:none}
.btn.two{background:#CBC3FA}
.code{font:700 2.5rem/1 ui-monospace,monospace;letter-spacing:.2em;text-align:center;margin:1.5rem 0;padding:1.25rem .5rem;background:#FDF0B8;border:2px dashed var(--ink);border-radius:14px}
.small{font-size:1rem;color:#46566A;margin:1.5rem 0 0}
a{color:inherit}
:focus-visible{outline:3px solid #23408E;outline-offset:3px}
@keyframes land{from{transform:translateY(-60px) rotate(-25deg);opacity:0}}
@keyframes steam{0%{opacity:0;transform:translateY(8px)}45%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.plate.pic{padding:0;overflow:hidden}.plate img{display:block;width:100%;height:100%;object-fit:cover}
.steam path{opacity:1}}
"""


def _dish(name: str) -> str:
    return (
        '<div class="plate" aria-hidden="true"><svg viewBox="0 0 120 120" stroke="#182232" stroke-width="3" stroke-linejoin="round" '
        f'stroke-linecap="round">{DISHES[name]}<g class="steam" transform="translate(0 -22)"><path d="M44 30q-7-8 0-15t0-15"/>'
        '<path d="M60 26q-7-8 0-15t0-15"/><path d="M76 30q-7-8 0-15t0-15"/></g></svg></div>'
    )


def _open_in_app(path: str) -> str:
    """Opens the Android app, or the landing page if it isn't installed."""
    return escape(
        f"intent://{path}#Intent;scheme=maksbuku;package={PACKAGE};S.browser_fallback_url={quote(SITE, safe='')};end"
    )


def _page(title: str, description: str, body: str, base: str = "", style: str = "market") -> str:
    image = f'<meta property="og:image" content="{escape(base)}/card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' if base else ""
    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<meta name="robots" content="noindex"><title>{escape(title)}</title><meta property="og:title" content="{escape(title)}">'
        f'<meta property="og:description" content="{escape(description)}">{image}<style>{CSS}</style></head>'
        f'<body class="{style}"><main>{body}</main></body></html>'
    )


def recipe(r: Recipe, dish: str, kitchen: str, base: str) -> str:
    items = "".join(
        f'<li><label><input type="checkbox"><span>{escape(i.name)}</span><b>{escape(i.quantity or "")}</b></label></li>' for i in r.ingredients
    )
    steps = "".join(f"<li>{escape(s.text)}</li>" for s in r.steps)
    sources = ", ".join(
        f'<a href="{escape(u)}" rel="nofollow noopener noreferrer">{escape(urlsplit(u).hostname or u)}</a>' for u in r.sources
    )
    picture = f'<div class="plate pic"><img src="/r/{r.share_id}/photo?v={r.photo}" alt=""></div>' if r.photo else _dish(dish)
    body = (
        f"{picture}<h1>{escape(r.title)}</h1>"
        + (f'<p class="from">From {escape(kitchen)}</p>' if kitchen else "")
        + (f'<p class="msg">{escape(r.share_message)}</p>' if r.share_message else "")
        + f'<h2>Ingredients <span lang="zh-Hans">材料</span></h2><ul>{items}</ul><h2>Steps <span lang="zh-Hans">做法</span></h2><ol>{steps}</ol>'
        + (f'<p class="small">Some changes were inspired by {sources}.</p>' if sources else "")
        + f'<a class="btn" style="margin-top:2rem" href="{_open_in_app("r/" + r.share_id)}">Save to my book <span lang="zh-Hans">存进我的食谱</span></a>'
        f'<a class="btn two" href="{SITE}">Get the Android app <span lang="zh-Hans">下载应用</span></a>'
        '<p class="small">Shared from Mak\'s Buku, a family recipe book.</p>'
    )
    names = ", ".join(i.name for i in r.ingredients[:5])
    return _page(f"{r.title} | {kitchen or 'Mak’s Buku'}", r.share_message or names, body, base, r.share_style)


def join(code: str, base: str) -> str:
    body = (
        f"{_dish('tehtarik')}<h1>Come into my kitchen <span lang=\"zh-Hans\">一起交流食谱</span></h1>"
        "<p class=\"from\">Join with this code in Mak's Buku, and you'll both see each other's recipes.</p>"
        f'<p class="code">{escape(code)}</p>'
        f'<a class="btn" href="{_open_in_app("join/" + code)}">Open in the app <span lang="zh-Hans">打开应用</span></a>'
        f'<a class="btn two" href="{SITE}">Get the Android app <span lang="zh-Hans">下载应用</span></a>'
        '<p class="small">Already installed? Open Friends, then type the code.</p>'
    )
    return _page("Come into my kitchen | Mak's Buku", "Join my kitchen and swap family recipes.", body, base, "picnic")


def gone() -> str:
    return _page(
        "Not shared any more", "", f"{_dish('claypot')}<h1>This recipe isn't shared any more</h1>"
        '<p class="from" lang="zh-Hans">这份食谱已停止分享。</p><p class="small">Ask the person who sent it for a new link.</p>'
        f'<a class="btn two" href="{SITE}">About Mak\'s Buku</a>',
    )


def respond(html: str, status: int = 200) -> HTMLResponse:
    return HTMLResponse(html, status, headers={"Content-Security-Policy": CSP, "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store"})
