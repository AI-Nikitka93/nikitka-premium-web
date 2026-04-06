#!/usr/bin/env python3
import argparse
import json
import re
import sys
from http.cookiejar import CookieJar
from urllib.error import HTTPError, URLError
from urllib.request import HTTPCookieProcessor, Request, build_opener


def fail(message: str) -> int:
    print(f"[VERIFY][FAIL] {message}")
    return 1


def ok(message: str) -> None:
    print(f"[VERIFY][OK] {message}")


def request_text(opener, method: str, url: str, payload: dict | None = None) -> tuple[int, str]:
    data = None
    headers = {}

    if payload is not None:
      data = json.dumps(payload).encode("utf-8")
      headers["content-type"] = "application/json"

    request = Request(url, data=data, headers=headers, method=method)

    try:
        with opener.open(request, timeout=25) as response:
            return response.status, response.read().decode("utf-8")
    except HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"{method} {url} -> HTTP {error.code}: {body}") from error
    except URLError as error:
        raise RuntimeError(f"{method} {url} -> URL error: {error}") from error


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify local NIKITKA PREMIUM storefront install.")
    parser.add_argument("--base-url", default="http://127.0.0.1:8787", help="Storefront base URL")
    args = parser.parse_args()

    base_url = args.base_url.rstrip("/")
    opener = build_opener(HTTPCookieProcessor(CookieJar()))

    try:
        status, home_html = request_text(opener, "GET", f"{base_url}/")
        if status != 200 or "NIKITKA PREMIUM" not in home_html:
            return fail("Home page did not return expected storefront markup.")
        ok("Home page responds with storefront markup")

        status, catalog_html = request_text(opener, "GET", f"{base_url}/catalog")
        if status != 200 or "/product/" not in catalog_html:
            return fail("Catalog page did not return product links.")
        ok("Catalog page responds with product links")

        match = re.search(r"/product/[^\"' ]+", catalog_html)
        if not match:
            return fail("Could not extract PDP slug from catalog markup.")

        product_path = match.group(0)
        status, pdp_html = request_text(opener, "GET", f"{base_url}{product_path}")
        if status != 200 or "Назад в каталог" not in pdp_html:
            return fail("PDP did not render expected content.")
        ok(f"PDP responds for {product_path}")

        status, ask_body = request_text(
            opener,
            "POST",
            f"{base_url}/api/concierge/ask",
            {
                "message": "Подбери подарок до 300 ★",
            },
        )
        ask_data = json.loads(ask_body)
        if status != 200 or not ask_data.get("ok") or not ask_data.get("answer"):
            return fail("Concierge API returned an invalid payload.")
        ok("Concierge API returns grounded answer payload")

        status, checkout_body = request_text(
            opener,
            "POST",
            f"{base_url}/api/checkout-intent",
            {
                "customerName": "Verifier",
                "customerContact": "@verifier",
                "items": [
                    {
                        "id": 1,
                        "title": "Verifier Product",
                        "quantity": 1,
                        "priceStars": 100,
                        "sku": "VERIFY-1",
                    }
                ],
            },
        )
        checkout_data = json.loads(checkout_body)
        if status != 200 or not checkout_data.get("ok") or not checkout_data.get("intentId"):
            return fail("Checkout intent API returned an invalid payload.")
        ok("Checkout intent API stores an order payload")

        status, request_code_body = request_text(
            opener,
            "POST",
            f"{base_url}/api/account/request-code",
            {
                "email": "verifier@example.com",
            },
        )
        request_code_data = json.loads(request_code_body)
        preview_code = request_code_data.get("previewCode")
        if status != 200 or not request_code_data.get("ok") or not preview_code:
            return fail("Account request-code API did not return a valid preview code.")
        ok("Account request-code API returns a local preview code")

        status, verify_code_body = request_text(
            opener,
            "POST",
            f"{base_url}/api/account/verify-code",
            {
                "email": "verifier@example.com",
                "fullName": "Verifier",
                "code": preview_code,
            },
        )
        verify_code_data = json.loads(verify_code_body)
        if status != 200 or not verify_code_data.get("ok"):
            return fail("Account verify-code API did not authenticate the customer.")
        ok("Account verify-code API authenticates the customer")

        status, account_html = request_text(opener, "GET", f"{base_url}/account")
        if status != 200 or "Доступно бонусов" not in account_html:
            return fail("Account dashboard did not render expected content.")
        ok("Account dashboard renders after sign-in")
    except Exception as error:  # noqa: BLE001
        return fail(str(error))

    print("[VERIFY][DONE] Storefront routes and APIs are responsive.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
