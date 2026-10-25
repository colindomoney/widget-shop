import sqlite3
import urllib.request
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

ROOT = Path(__file__).resolve().parents[2]
DB = ROOT / "data" / "shop.sqlite"
IMAGES = ROOT / "data" / "images"

app = FastAPI(title="Widget Shop warehouse")


class ImageImport(BaseModel):
    product_id: int
    url: str


def connect():
    return sqlite3.connect(DB, timeout=5)


@app.get("/stock/{product_id}")
def stock(product_id: int):
    if not DB.exists():
        raise HTTPException(status_code=503, detail="The catalogue is not ready")
    con = connect()
    try:
        row = con.execute("SELECT stock FROM products WHERE id = ?", (product_id,)).fetchone()
    finally:
        con.close()
    if row is None:
        raise HTTPException(status_code=404, detail="No such product")
    return {"product_id": product_id, "stock": row[0]}


@app.post("/import-image")
def import_image(body: ImageImport):
    IMAGES.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(body.url, headers={"User-Agent": "widget-shop-warehouse"})
    with urllib.request.urlopen(request, timeout=15) as response:
        data = response.read(2_000_000)
    dest = IMAGES / f"{body.product_id}.bin"
    dest.write_bytes(data)
    return {"product_id": body.product_id, "bytes": len(data), "saved": dest.name}
