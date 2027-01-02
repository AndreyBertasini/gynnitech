#!/usr/bin/env python3
"""Avvisa i motori che usano IndexNow (Bing, Yandex, Naver, Seznam) delle pagine cambiate.

Legge le sitemap pubblicate e invia gli URL con lastmod negli ultimi GIORNI giorni (0 = tutti).
La chiave è pubblica per definizione del protocollo: sta in public/<chiave>.txt.
"""
import datetime
import json
import os
import re
import urllib.error
import urllib.request

HOST = "ginnytech.it"
KEY = "56f46990a9f934813978595c535181e9"


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "indexnow-submit"}), timeout=60) as r:
        return r.read().decode()


def main():
    days = int(os.environ.get("GIORNI", "3"))
    limit = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    urls = []
    for sitemap in re.findall(r"<loc>([^<]+)</loc>", get(f"https://{HOST}/sitemap-index.xml")):
        for entry in re.findall(r"<url>(.*?)</url>", get(sitemap), re.S):
            loc = re.search(r"<loc>([^<]+)</loc>", entry).group(1)
            lastmod = re.search(r"<lastmod>([^<]{10})", entry)
            if days == 0 or (lastmod and lastmod.group(1) >= limit):
                urls.append(loc)
    assert get(f"https://{HOST}/{KEY}.txt").strip() == KEY, "file della chiave non pubblicato"
    print(f"{len(urls)} URL da inviare")
    for i in range(0, len(urls), 10000):
        body = {"host": HOST, "key": KEY, "urlList": urls[i:i + 10000]}
        req = urllib.request.Request("https://api.indexnow.org/indexnow", data=json.dumps(body).encode(),
                                     headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": "indexnow-submit"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                print("risposta:", r.status)
        except urllib.error.HTTPError as e:
            raise SystemExit(f"risposta {e.code}: {e.read().decode(errors='replace')[:500]}")


if __name__ == "__main__":
    main()
