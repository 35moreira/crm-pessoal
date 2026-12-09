import { describe, expect, it } from "vitest";
import { blocksToText, buildTree, descendantIds, searchNotes } from "@/lib/notes";
import type { NotePage } from "@/lib/types";

const n = (id: string, title: string, parentId?: string, content: unknown[] = [], updatedAt = "2026-12-01"): NotePage => ({ id, createdAt: "", title, parentId, content, updatedAt });

describe("notas", () => {
  it("blocksToText apanha filhos", () => {
    const blocks = [{ content: [{ type: "text", text: "Pai" }], children: [{ content: [{ type: "text", text: "Filho" }], children: [] }] }];
    expect(blocksToText(blocks)).toContain("Pai");
    expect(blocksToText(blocks)).toContain("Filho");
  });
  it("pesquisa ignora acentos e maiúsculas", () => {
    const notes = [n("a", "Matemática"), n("b", "Outra", undefined, [{ content: [{ type: "text", text: "integrais de MATEMÁTICA" }] }], "2026-12-05")];
    expect(searchNotes(notes, "matematica").map((x) => x.id)).toEqual(["b", "a"]);
  });
  it("descendentes e árvore", () => {
    const notes = [n("a", "A"), n("b", "B", "a"), n("c", "C", "b"), n("d", "D")];
    expect(descendantIds(notes, "a").sort()).toEqual(["b", "c"]);
    const tree = buildTree(notes);
    expect(tree.map((t) => t.page.id)).toEqual(["a", "d"]);
    expect(tree[0].children[0].children[0].page.id).toBe("c");
  });
});
