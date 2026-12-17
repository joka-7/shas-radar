"""Tests for app/operator_token.py."""

import pytest

from app.operator_token import (
    OperatorTokenError,
    operator_token_from_environ,
    presents_operator_token,
)

TOKEN = "t" * 32


class TestOperatorTokenFromEnviron:
    @pytest.mark.parametrize(
        ("environ", "expected"),
        [
            ({}, None),
            ({"HEALTH_TOKEN": "   "}, None),
            ({"HEALTH_TOKEN": TOKEN}, TOKEN),
            ({"HEALTH_TOKEN": f" {TOKEN}\n"}, TOKEN),
        ],
    )
    def test_reads_the_token_or_none(self, environ, expected):
        assert operator_token_from_environ(environ) == expected

    def test_a_short_token_fails_startup_without_echoing_it(self):
        with pytest.raises(OperatorTokenError, match="at least 32 characters, got 6") as err:
            operator_token_from_environ({"HEALTH_TOKEN": "secret"})
        assert "secret" not in str(err.value).replace("HEALTH_TOKEN", "")

    @pytest.mark.parametrize("token", ["é" * 32, "t" * 31 + "\x7f", "t" * 16 + "\x01" + "t" * 16])
    def test_a_token_no_header_could_carry_fails_startup(self, token):
        with pytest.raises(OperatorTokenError, match="HEALTH_TOKEN must be printable ASCII"):
            operator_token_from_environ({"HEALTH_TOKEN": token})


class TestPresentsOperatorToken:
    @pytest.mark.parametrize(
        ("authorization", "token", "expected"),
        [
            (f"Bearer {TOKEN}", TOKEN, True),
            (f"bearer {TOKEN}", TOKEN, True),
            (f"Bearer {TOKEN}", None, False),
            (None, TOKEN, False),
            ("", TOKEN, False),
            (TOKEN, TOKEN, False),
            (f"Basic {TOKEN}", TOKEN, False),
            (f"Bearer {TOKEN}x", TOKEN, False),
            (f"Bearer {TOKEN[:-1]}", TOKEN, False),
            ("Bearer ", TOKEN, False),
            ("Bearer שלום", TOKEN, False),
        ],
    )
    def test_only_the_configured_bearer_token_passes(self, authorization, token, expected):
        assert presents_operator_token(authorization, token) is expected
