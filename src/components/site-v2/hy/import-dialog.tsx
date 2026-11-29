"use client";

import { useEffect, useRef, useState } from "react";
import {
  CircleCheck,
  ClipboardPaste,
  Check,
  FilePlus2,
  ImagePlus,
  Layers,
  ScanText,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { matchStore, sameStore } from "@/lib/order-import/match-store";
import { checkStoreTotal, parseOrderText, type ImportedItem, type ImportedStore } from "@/lib/order-import/parse-order";
import { planImport, type PlannedLot } from "@/lib/order-import/plan-import";
import { isBlankGroup } from "@/lib/order-import/to-groups";
import { recognizeImages } from "@/lib/order-import/ocr";
import { brl } from "@/lib/site-v2/home-data";
import { GAMES, asLots, blankItem, blankPedido, type MItem, type MPedido } from "@/lib/site-v2/montar-model";
import type { GameTag } from "@/lib/types/signup";
import { HyModal } from "./modal";

const GAME_KEY = "t1.importar.jogo";
const SKIP = "__nao_importar";

type Step = "input" | "reading" | "review" | "confirm-store" | "confirm-lots";
interface Block extends ImportedStore {
  key: string;
  targetId: string;
}

export interface ImportStore {
  id: string;
  name: string;
  pedidos: MPedido[];
}

function savedGame(): GameTag {
  try {
    const v = localStorage.getItem(GAME_KEY) as GameTag | null;
    if (v && GAMES.some((g) => g.id === v)) return v;
  } catch {
    /* ignora */
  }
  return "magic";
}
const cartas = (k: number) => `${k} ${k === 1 ? "carta" : "cartas"}`;
const uid = () => crypto.randomUUID();

/**
 * "Importar itens do pedido" (pedido-montar.html do protótipo): print (lido no aparelho)
 * ou texto colado → conferência → avisos → aplicar. Mesma lógica de src/lib/order-import.
 */
export function ImportDialogHy({
  open,
  onClose,
  stores,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  /** Lojas onde os itens podem entrar (1 = importar nesta loja; várias = pedido com várias lojas). */
  stores: ImportStore[];
  /** Pedidos novos por loja + quantas cartas entraram + a primeira loja alterada. */
  onApply: (next: Record<string, MPedido[]>, total: number, firstStoreId: string | null) => void;
}) {
  const [mode, setMode] = useState<"print" | "texto">("print");
  const [step, setStep] = useState<Step>("input");
  const [files, setFiles] = useState<File[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [game, setGame] = useState<GameTag>("magic");
  const [p, setP] = useState(0);
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [dup, setDup] = useState(false);
  const [frozen, setFrozen] = useState<{ current: Record<string, ReturnType<typeof asLots>>; plan: PlannedLot[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [wasOpen, setWasOpen] = useState(false);

  // Abre sempre do começo (como openImport do protótipo).
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setMode("print");
      setStep("input");
      setFiles([]);
      setUrls([]);
      setText("");
      setGame(savedGame());
      setError(null);
      setBlocks([]);
      setDup(false);
      setFrozen(null);
    }
  }
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const many = stores.length > 1;
  const sName = (id: string) => stores.find((s) => s.id === id)?.name ?? "";
  const targets = stores.map((s) => ({ id: s.id, name: s.name }));

  function addFiles(list: FileList | File[]) {
    const imgs = [...list].filter((f) => /^image\//.test(f.type));
    if (!imgs.length) return;
    const next = [...files, ...imgs].slice(0, 6);
    setFiles(next);
    setUrls(next.map((f) => URL.createObjectURL(f)));
    setError(null);
  }
  function rmFile(i: number) {
    const next = files.filter((_, j) => j !== i);
    setFiles(next);
    setUrls(next.map((f) => URL.createObjectURL(f)));
  }

  const usable = () =>
    blocks
      .filter((b) => b.targetId !== SKIP)
      .map((b) => ({ ...b, items: b.items.filter((i) => i.name.trim()) }))
      .filter((b) => b.items.length);
  const mismatches = () => usable().filter((b) => b.name.trim() && !sameStore(b.name, sName(b.targetId)));
  const hasOpenLots = (id: string) => (frozen?.current[id] ?? []).some((g) => !isBlankGroup(g));
  const count = usable().reduce((a, b) => a + b.items.length, 0);

  function toReview(parsed: ImportedStore[]) {
    if (!parsed.length) {
      setError(
        mode === "print"
          ? "Não encontramos cartas nesse print. Tente uma imagem mais nítida, sem zoom reduzido, mostrando a tabela de cartas da loja."
          : "Não encontramos cartas nesse texto. Copie a página inteira do pedido (Ctrl+A, Ctrl+C) e cole aqui.",
      );
      setStep("input");
      return;
    }
    const used: Record<string, boolean> = {};
    setBlocks(
      parsed.map((s, i) => {
        let t = targets.length === 1 ? targets[0] : matchStore(s.name, targets);
        if (t && used[t.id] && targets.length > 1) t = null;
        if (t) used[t.id] = true;
        return { ...s, key: `${i}-${s.orderNumber ?? ""}`, targetId: t ? t.id : SKIP };
      }),
    );
    setStep("review");
  }

  async function read() {
    setError(null);
    try {
      localStorage.setItem(GAME_KEY, game);
    } catch {
      /* ignora */
    }
    if (mode === "texto") return toReview(parseOrderText(text).stores);
    setStep("reading");
    setP(0);
    setLabel("Preparando o leitor…");
    try {
      const txt = await recognizeImages(files, (pp, lb) => {
        setP(pp);
        setLabel(lb);
      });
      toReview(parseOrderText(txt).stores);
    } catch {
      setError("Não foi possível ler a imagem agora. Verifique sua conexão (o leitor é baixado na primeira vez) ou use “Colar texto”.");
      setStep("input");
    }
  }

  function proceed() {
    const current: Record<string, ReturnType<typeof asLots>> = {};
    for (const s of stores) current[s.id] = asLots(s.pedidos);
    const plan = planImport(
      current,
      usable().map((b) => ({ storeId: b.targetId, orderNumber: b.orderNumber ?? "", items: b.items })),
    );
    setFrozen({ current, plan });
    setStep(mismatches().length ? "confirm-store" : "confirm-lots");
  }

  function apply() {
    if (!frozen) return;
    const next: Record<string, MPedido[]> = {};
    let total = 0;
    let first: string | null = null;
    for (const lot of frozen.plan) {
      const items = dup ? [...lot.items, ...lot.duplicates] : lot.items;
      if (!items.length) continue;
      const base = next[lot.storeId] ?? stores.find((s) => s.id === lot.storeId)?.pedidos ?? [];
      const mapped: MItem[] = items.map((i: ImportedItem) => ({
        id: uid(),
        kind: "cartas-avulsas",
        name: i.name,
        game,
        accessory: "",
        qty: i.quantity,
        price: i.unitPrice,
        priceMode: "unit",
      }));
      const target = lot.action === "append" ? base.find((pd) => pd.id === lot.targetGroupId) : undefined;
      next[lot.storeId] = target
        ? base.map((pd) => (pd.id === target.id ? { ...pd, items: [...pd.items.filter((it) => !blankItem(it)), ...mapped] } : pd))
        : [...base.filter((pd) => !blankPedido(pd)), { id: uid(), orderNumber: lot.orderNumber, items: mapped }];
      total += mapped.length;
      if (first === null) first = lot.storeId;
    }
    onApply(next, total, first);
  }

  const setBlock = (bi: number, patch: Partial<Block>) => setBlocks((bs) => bs.map((b, i) => (i === bi ? { ...b, ...patch } : b)));
  const setItem = (bi: number, ii: number, patch: Partial<ImportedItem>) =>
    setBlocks((bs) =>
      bs.map((b, i) => {
        if (i !== bi) return b;
        return {
          ...b,
          items: b.items.map((it, j) => {
            if (j !== ii) return it;
            const n = { ...it, ...patch, doubtful: false };
            return { ...n, total: Math.round(n.unitPrice * n.quantity * 100) / 100 };
          }),
        };
      }),
    );

  const desc =
    step === "review"
      ? "Confira o que foi lido antes de usar. Você pode corrigir qualquer valor."
      : step === "confirm-store"
        ? "Atenção: lojas diferentes."
        : step === "confirm-lots"
          ? "Veja o que será feito com os itens."
          : "Envie o print do pedido na loja (ex.: Liga) ou cole o texto da página. A imagem é lida no seu aparelho e não é enviada nem guardada.";

  const checkHTML = (b: Block) => {
    const check = checkStoreTotal(b);
    if (check.matches === true)
      return (
        <p className="hy-ok">
          <CircleCheck aria-hidden="true" />
          Soma dos itens {brl(check.sum)} = total da loja no pedido
        </p>
      );
    if (check.matches === false)
      return (
        <p className="hy-warn">
          <TriangleAlert aria-hidden="true" />
          Soma dos itens {brl(check.sum)} é diferente do total da loja no pedido ({brl(b.storeTotal || 0)}). Confira as linhas — algum
          valor pode ter sido lido errado.
        </p>
      );
    return <p className="fine">Soma dos itens: {brl(check.sum)} (não achamos o total da loja para conferir).</p>;
  };

  let body: React.ReactNode = null;
  let foot: React.ReactNode = null;
  if (step === "input") {
    const can = mode === "print" ? files.length > 0 : text.trim().length > 0;
    body = (
      <>
        <div className="seg hy-imode" role="tablist" aria-label="Como importar">
          {(
            [
              ["print", ImagePlus, "Enviar print"],
              ["texto", ClipboardPaste, "Colar texto"],
            ] as const
          ).map(([v, Icon, lb]) => (
            // aria-pressed vem do protótipo: o CSS do seletor (.seg) depende dele.
            // eslint-disable-next-line jsx-a11y/role-supports-aria-props
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={mode === v}
              aria-pressed={mode === v}
              onClick={() => {
                setMode(v);
                setError(null);
              }}
            >
              <Icon aria-hidden="true" />
              {lb}
            </button>
          ))}
        </div>
        {mode === "print" ? (
          <>
            <input
              type="file"
              id="imFile"
              accept="image/*"
              multiple
              className="sr"
              aria-label="Escolher prints do pedido"
              ref={fileRef}
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <button type="button" className="hy-drop" onClick={() => fileRef.current?.click()}>
              <ImagePlus aria-hidden="true" />
              <b>Escolher print(s)</b>
              <span>Ou arraste aqui / cole com Ctrl+V. Pedido grande? Envie em partes (até 6).</span>
            </button>
            {urls.length > 0 && (
              <div className="hy-thumbs">
                {urls.map((u, i) => (
                  <div className="hy-thumb" key={u}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- prévia local do print */}
                    <img src={u} alt={`Print ${i + 1}`} />
                    <button type="button" className="icon-btn" aria-label={`Remover print ${i + 1}`} onClick={() => rmFile(i)}>
                      <X aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="fine">Dica: dê zoom na tabela de cartas antes do print. Quanto mais nítido, melhor a leitura.</p>
          </>
        ) : (
          <div className="field">
            <label htmlFor="imText">Texto do pedido</label>
            <textarea
              className="textarea"
              id="imText"
              rows={7}
              placeholder="Na página do pedido: Ctrl+A para selecionar tudo, Ctrl+C para copiar e cole aqui."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
        )}
        <div className="field">
          <label htmlFor="imGame">Jogo das cartas</label>
          <select className="select" id="imGame" value={game} onChange={(e) => setGame(e.target.value as GameTag)}>
            {GAMES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.id === "outro" ? "Outro jogo" : g.label}
              </option>
            ))}
          </select>
        </div>
        {error && (
          <div className="alert alert--warn" role="alert">
            <TriangleAlert aria-hidden="true" />
            <div>
              <p>{error}</p>
            </div>
          </div>
        )}
      </>
    );
    foot = (
      <>
        <button type="button" className="pill pill-ghost" data-close>
          Cancelar
        </button>
        <button type="button" className="pill pill-blue" disabled={!can} onClick={() => void read()}>
          <ScanText aria-hidden="true" />
          {mode === "print" ? "Ler print" : "Ler texto"}
        </button>
      </>
    );
  } else if (step === "reading") {
    body = (
      <div className="hy-reading" aria-live="polite">
        <span className="hy-spin" aria-hidden="true"></span>
        <b id="imLabel">{label}</b>
        <div className="progress">
          <i id="imBar" style={{ width: `${Math.round(p * 100)}%` }}></i>
        </div>
      </div>
    );
  } else if (step === "review") {
    body = blocks.map((b, bi) => {
      const skipped = b.targetId === SKIP;
      return (
        <div className={"hy-rblock" + (skipped ? " is-skip" : "")} key={b.key}>
          <div className="hy-rhead">
            <div className="hy-rname">
              <small>Lido no pedido</small>
              <b>{b.name || "Loja não identificada"}</b>
            </div>
            <div className="field">
              <label htmlFor={`imNo${bi}`}>Nº do pedido</label>
              <input
                className="input"
                id={`imNo${bi}`}
                value={b.orderNumber ?? ""}
                placeholder="Digite o nº"
                onChange={(e) => setBlock(bi, { orderNumber: e.target.value })}
              />
            </div>
            {many && (
              <div className="field">
                <label htmlFor={`imTo${bi}`}>Colocar na loja</label>
                <select className="select" id={`imTo${bi}`} value={b.targetId} onChange={(e) => setBlock(bi, { targetId: e.target.value })}>
                  {targets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                  <option value={SKIP}>Não importar</option>
                </select>
              </div>
            )}
          </div>
          {skipped && many && (
            <p className="hy-warn">Essa loja não foi reconhecida entre as lojas do seu pedido. Escolha a loja ou deixe sem importar.</p>
          )}
          <div className="hy-rows">
            <div className="hy-row hy-row-h" aria-hidden="true">
              <span>Carta</span>
              <span>Qtd</span>
              <span>Unitário</span>
              <span>Total</span>
              <span></span>
            </div>
            {b.items.map((it, ii) => (
              <div className={"hy-row" + (it.doubtful ? " is-doubt" : "")} key={ii}>
                <input className="input" aria-label="Nome da carta" value={it.name} onChange={(e) => setItem(bi, ii, { name: e.target.value })} />
                <input
                  className="input"
                  aria-label="Quantidade"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={it.quantity}
                  onChange={(e) => setItem(bi, ii, { quantity: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
                />
                <input
                  className="input"
                  aria-label="Preço unitário"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={it.unitPrice}
                  onChange={(e) => setItem(bi, ii, { unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                />
                <span className="hy-tot">{brl(it.total)}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remover ${it.name || "item"}`}
                  onClick={() => setBlock(bi, { items: b.items.filter((_, j) => j !== ii) })}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          <div>{checkHTML(b)}</div>
          {!String(b.orderNumber ?? "").trim() && !skipped && (
            <p className="hy-warn">
              Não conseguimos ler o nº do pedido. Digite acima para juntar ao pedido certo; sem número, será aberto um pedido novo.
            </p>
          )}
          {b.items.some((i) => i.doubtful) && <p className="hy-warn">Linhas destacadas: leitura incerta, confira nome e valores.</p>}
        </div>
      );
    });
    foot = (
      <>
        <button type="button" className="pill pill-ghost" onClick={() => setStep("input")}>
          Voltar
        </button>
        <button type="button" className="pill pill-blue" disabled={!count} onClick={proceed}>
          Usar {count} {count === 1 ? "item" : "itens"}
        </button>
      </>
    );
  } else if (step === "confirm-store") {
    body = mismatches().map((b) => (
      <div className="alert alert--warn" key={b.key}>
        <TriangleAlert aria-hidden="true" />
        <div>
          <p>
            Você está adicionando itens na loja <strong>{sName(b.targetId)}</strong>, mas durante a leitura vimos que esse pedido é da loja{" "}
            <strong>{b.name}</strong>. São lojas diferentes. Deseja continuar mesmo assim?
          </p>
        </div>
      </div>
    ));
    foot = (
      <>
        <button type="button" className="pill pill-ghost" onClick={() => setStep("review")}>
          Voltar para editar
        </button>
        <button type="button" className="pill pill-blue" onClick={() => setStep("confirm-lots")}>
          Continuar mesmo assim
        </button>
      </>
    );
  } else if (step === "confirm-lots" && frozen) {
    const dupTotal = frozen.plan.reduce((a, l) => a + l.duplicates.length, 0);
    body = (
      <>
        {frozen.plan.map((lot, li) => {
          const k = lot.items.length + (dup ? lot.duplicates.length : 0);
          const nm = sName(lot.storeId);
          const dot = /[.!?]$/.test(nm) ? "" : ".";
          const num = lot.orderNumber.replace(/^#/, "");
          let txt: React.ReactNode;
          if (lot.action === "append")
            txt = (
              <>
                Vimos que o pedido <strong>#{num}</strong> já está aberto na loja <strong>{nm}</strong>
                {dot}{" "}
                {k > 0 ? (
                  <>
                    {k === 1 ? "" : "As "}
                    <strong>{cartas(k)}</strong> {k === 1 ? "será incluída" : "serão incluídas"} nesse pedido.
                  </>
                ) : (
                  "Nenhuma carta nova será incluída."
                )}
              </>
            );
          else if (lot.orderNumber && !hasOpenLots(lot.storeId))
            txt = (
              <>
                Será aberto o <strong>pedido #{num}</strong> na loja <strong>{nm}</strong> com {cartas(k)}.
              </>
            );
          else if (lot.orderNumber)
            txt = (
              <>
                Vimos que o pedido <strong>#{num}</strong> é diferente dos que já estão abertos na loja <strong>{nm}</strong>
                {dot} Será aberto um <strong>novo pedido</strong> com esse número e {cartas(k)}.
              </>
            );
          else
            txt = (
              <>
                Esse pedido está sem número. Será aberto um <strong>novo pedido sem número</strong> na loja <strong>{nm}</strong> com {cartas(k)}{" "}
                (você pode preencher o número depois).
              </>
            );
          const d = lot.duplicates.length;
          const Icon = lot.action === "append" ? Layers : FilePlus2;
          return (
            <div className="hy-lot" key={li}>
              <Icon aria-hidden="true" />
              <div>
                <p>{txt}</p>
                {d > 0 && (
                  <p className="hy-warn">
                    {d === 1 ? "1 carta já estava nesse pedido" : `${d} cartas já estavam nesse pedido`} ({lot.duplicates.map((x) => x.name).join(", ")})
                    {d === 1
                      ? dup
                        ? " e será incluída de novo."
                        : " e não será repetida."
                      : dup
                        ? " e serão incluídas de novo."
                        : " e não serão repetidas."}
                  </p>
                )}
              </div>
            </div>
          );
        })}
        {dupTotal > 0 && (
          <label className="hy-check">
            <input type="checkbox" id="imDup" checked={dup} onChange={(e) => setDup(e.target.checked)} />
            Incluir as cartas repetidas mesmo assim
          </label>
        )}
      </>
    );
    foot = (
      <>
        <button type="button" className="pill pill-ghost" onClick={() => setStep("review")}>
          Voltar para editar
        </button>
        <button type="button" className="pill pill-blue" onClick={apply}>
          <Check aria-hidden="true" />
          OK
        </button>
      </>
    );
  }

  return (
    <HyModal open={open} onClose={onClose} id="importModal" titleId="importTitle" className="modal modal--lg" head={false}>
      <div
        style={{ display: "contents" }}
        onPaste={(e) => {
          if (step !== "input" || mode !== "print") return;
          const imgs = [...e.clipboardData.items]
            .filter((i) => /^image\//.test(i.type))
            .map((i) => i.getAsFile())
            .filter((f): f is File => !!f);
          if (imgs.length) {
            e.preventDefault();
            addFiles(imgs);
          }
        }}
        onDragOver={(e) => step === "input" && e.preventDefault()}
        onDrop={(e) => {
          if (step === "input" && mode === "print") {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }
        }}
      >
        <div className="modal-head">
          <div>
            <h2 className="modal-title" id="importTitle">
              {many ? "Importar pedido com várias lojas" : "Importar itens do pedido"}
            </h2>
            <p className="fine mt-8" id="importDesc">
              {desc}
            </p>
          </div>
          <button type="button" className="icon-btn" data-close aria-label="Fechar">
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body" id="importBody">
          {body}
        </div>
        <div className="modal-foot" id="importFoot" hidden={!foot}>
          {foot}
        </div>
      </div>
    </HyModal>
  );
}
