import { afterEach, describe, expect, it, vi } from "vitest";

import { artOrLoading } from "../src/render";

afterEach(() => vi.unstubAllGlobals());

describe("artOrLoading", () => {
	it("returns the loading image first, then the cached cover without waiting", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } })),
		);
		const ready = new Promise<void>((resolve) => expect(artOrLoading("https://img/a", "LOADING", resolve)).toBe("LOADING"));
		await ready;
		expect(artOrLoading("https://img/a", "LOADING", () => {})).toBe("data:image/jpeg;base64,AQID");
	});

	it("returns undefined when there is no image", () => {
		expect(artOrLoading(undefined, "LOADING", () => {})).toBeUndefined();
	});
});
