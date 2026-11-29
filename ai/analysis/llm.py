"""One function that asks a model for JSON, with an offline mode.

    AI_PROVIDER=fake       (default) replays a reply recorded in ai/analysis/recorded/<label>.json.
                           The recorded replies in this repo were WRITTEN BY HAND for the course,
                           from real result packs. They are labelled as such inside each file.
    AI_PROVIDER=anthropic  calls the Anthropic API. Needs ANTHROPIC_API_KEY in the environment
                           (or an `ant auth login` profile). Never put the key in a file.
"""
import json
import os
import pathlib
import sys

RECORDED = pathlib.Path(__file__).resolve().parent / "recorded"
MODEL = os.environ.get("AI_MODEL", "claude-opus-5-5")


def provider(argv=None):
    if "--live" in (argv if argv is not None else sys.argv):
        return "anthropic"
    return os.environ.get("AI_PROVIDER", "fake")


def ask_json(system, user, schema, label, which=None):
    """Return (reply_dict, info). `label` picks the recorded reply in fake mode."""
    which = which or provider()
    if which == "fake":
        path = RECORDED / f"{label}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        return data["reply"], {"provider": "fake", "source": str(path.name), "note": data["_note"]}

    import anthropic  # imported here so the offline path needs no package

    client = anthropic.Anthropic()
    try:
        response = _create(client, system, user, schema)
    except TypeError as error:  # the SDK found no credentials before sending anything
        raise SystemExit(f"No Anthropic credentials found ({error}). "
                         "Set ANTHROPIC_API_KEY in your shell, or run offline with AI_PROVIDER=fake.")
    if response.stop_reason == "refusal":
        raise RuntimeError(f"the model declined the request: {response.stop_details}")
    if response.stop_reason == "max_tokens":
        raise RuntimeError("the reply was cut off at max_tokens; the JSON is incomplete")
    text = next(block.text for block in response.content if block.type == "text")
    usage = response.usage
    return json.loads(text), {"provider": "anthropic", "model": response.model,
                              "input_tokens": usage.input_tokens, "output_tokens": usage.output_tokens}


def _create(client, system, user, schema):
    return client.messages.create(
        model=MODEL,
        max_tokens=16000,
        thinking={"type": "adaptive"},
        output_config={"effort": "medium", "format": {"type": "json_schema", "schema": schema}},
        system=system,
        messages=[{"role": "user", "content": user}],
    )
