"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { classify, learnKey } from "./classify";
import { deleteClientData, isBackup, loadAll, saveClientData, saveClients, type Backup } from "./db";
import { month } from "./format";
import { toTransactions, type ParsedTransaction } from "./parse";
import { sampleClient } from "./sample";
import { emptyClientData, type Client, type ClientData, type MonthClosing } from "./types";

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function useErp() {
  const [clients, setClients] = useState<Client[]>([]);
  const [data, setData] = useState<Record<string, ClientData>>({});
  const [ready, setReady] = useState(false);
  // 비동기 작업 중에도 최신 값을 읽기 위한 ref
  const dataRef = useRef(data);
  const clientsRef = useRef(clients);

  useEffect(() => {
    loadAll().then(({ clients, data }) => {
      clientsRef.current = clients;
      dataRef.current = data;
      setClients(clients);
      setData(data);
      setReady(true);
    });
  }, []);

  const commitClients = useCallback((next: Client[]) => {
    clientsRef.current = next;
    setClients(next);
    saveClients(next);
  }, []);

  const updateData = useCallback((id: string, fn: (d: ClientData) => ClientData) => {
    const next = fn(dataRef.current[id] ?? emptyClientData());
    dataRef.current = { ...dataRef.current, [id]: next };
    setData(dataRef.current);
    saveClientData(id, next);
  }, []);

  const isClosed = (d: ClientData, date: string) => !!d.closing[month(date)]?.closed;

  /** 승인·마감되지 않은 거래를 다시 분류한다 (업체 정보나 학습 내용이 바뀌었을 때) */
  const reclassify = useCallback(
    (id: string, client: Client) =>
      updateData(id, (d) => ({
        ...d,
        transactions: d.transactions.map((t) => {
          if (t.status === "approved" || isClosed(d, t.date)) return t;
          const account = classify(t, { learned: d.learned, client });
          return { ...t, account, status: account ? "auto" : "review" };
        }),
      })),
    [updateData],
  );

  return {
    ready,
    clients,
    data,

    addClient(fields: Omit<Client, "id" | "createdAt">) {
      const client: Client = { ...fields, id: newId(), createdAt: new Date().toISOString() };
      commitClients([...clientsRef.current, client]);
      updateData(client.id, () => emptyClientData());
      return client.id;
    },

    addSampleClient() {
      const { client, data } = sampleClient(newId());
      commitClients([...clientsRef.current, client]);
      updateData(client.id, () => data);
      return client.id;
    },

    updateClient(client: Client) {
      commitClients(clientsRef.current.map((c) => (c.id === client.id ? client : c)));
      reclassify(client.id, client);
    },

    removeClient(id: string) {
      commitClients(clientsRef.current.filter((c) => c.id !== id));
      const next = { ...dataRef.current };
      delete next[id];
      dataRef.current = next;
      setData(next);
      deleteClientData(id);
    },

    /** 파일에서 읽은 거래를 넣는다. 중복과 마감된 달의 거래는 건너뛴다 */
    importParsed(id: string, parsed: ParsedTransaction[]) {
      const client = clientsRef.current.find((c) => c.id === id);
      const d = dataRef.current[id] ?? emptyClientData();
      const ids = new Set(d.transactions.map((t) => t.id));
      const fresh = parsed.filter((p) => !ids.has(p.id));
      const open = fresh.filter((p) => !isClosed(d, p.date));
      const txs = toTransactions(open, { learned: d.learned, client });
      updateData(id, (cur) => ({ ...cur, transactions: [...cur.transactions, ...txs] }));
      return { added: txs.length, duplicate: parsed.length - fresh.length, closed: fresh.length - open.length };
    },

    /** 계정을 지정하면 승인 처리하고, 같은 거래처의 미승인 거래에도 적용한다 */
    setAccount(id: string, txId: string, code: string) {
      updateData(id, (d) => {
        const target = d.transactions.find((t) => t.id === txId);
        if (!target || isClosed(d, target.date)) return d;
        const key = learnKey(target);
        const learned = { ...d.learned };
        if (code) learned[key] = code;
        else delete learned[key];
        return {
          ...d,
          learned,
          transactions: d.transactions.map((t) => {
            if (t.id === txId) return { ...t, account: code, status: code ? "approved" : "review" };
            if (code && t.status !== "approved" && !isClosed(d, t.date) && learnKey(t) === key) {
              return { ...t, account: code, status: "auto" };
            }
            return t;
          }),
        };
      });
    },

    setApproved(id: string, txIds: string[], approved: boolean) {
      const set = new Set(txIds);
      updateData(id, (d) => ({
        ...d,
        transactions: d.transactions.map((t) =>
          set.has(t.id) && t.account && !isClosed(d, t.date) ? { ...t, status: approved ? "approved" : "auto" } : t,
        ),
      }));
    },

    setClosing(id: string, m: string, patch: Partial<MonthClosing>) {
      updateData(id, (d) => ({
        ...d,
        closing: { ...d.closing, [m]: { ...(d.closing[m] ?? { reviewed: false, closed: false }), ...patch } },
      }));
    },

    setSourceLabel(id: string, sourceName: string, label: string) {
      updateData(id, (d) => ({ ...d, sourceLabels: { ...d.sourceLabels, [sourceName]: label } }));
    },

    deleteSource(id: string, sourceName: string) {
      updateData(id, (d) => ({
        ...d,
        transactions: d.transactions.filter((t) => t.sourceName !== sourceName || isClosed(d, t.date)),
      }));
    },

    exportBackup(): Backup {
      return { app: "my-erp", version: 1, exportedAt: new Date().toISOString(), clients: clientsRef.current, data: dataRef.current };
    },

    importBackup(raw: unknown): boolean {
      if (!isBackup(raw)) return false;
      for (const c of clientsRef.current) if (!raw.data[c.id]) deleteClientData(c.id);
      commitClients(raw.clients);
      dataRef.current = {};
      for (const c of raw.clients) updateData(c.id, () => ({ ...emptyClientData(), ...raw.data[c.id] }));
      return true;
    },
  };
}

export type Erp = ReturnType<typeof useErp>;
