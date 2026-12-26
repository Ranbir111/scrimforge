"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { StandingEntry } from "./scoring";
import { buildCsv } from "./utils";

export function exportStandingsCsv(
  title: string,
  standings: StandingEntry[],
  mode: "match" | "overall"
) {
  const safeName = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const headers =
    mode === "match"
      ? [
          "Rank",
          "Team",
          "Tag",
          "Status",
          "Placement",
          "Booyah",
          "Kills",
          "Placement Points",
          "Kill Points",
          "Bonus",
          "Deductions",
          "Total Points",
        ]
      : [
          "Rank",
          "Team",
          "Tag",
          "Matches",
          "Booyahs",
          "Kills",
          "Placement Points",
          "Kill Points",
          "Bonus",
          "Deductions",
          "Total Points",
        ];

  const rows = standings.map((s) =>
    mode === "match"
      ? [
          s.rank,
          s.teamName,
          s.teamTag,
          s.participationStatus || "played",
          s.placement ?? "—",
          s.booyahs,
          s.kills,
          s.placementPoints,
          s.killPoints,
          s.bonusPoints,
          s.deductionPoints,
          s.totalPoints,
        ]
      : [
          s.rank,
          s.teamName,
          s.teamTag,
          s.matches,
          s.booyahs,
          s.kills,
          s.placementPoints,
          s.killPoints,
          s.bonusPoints,
          s.deductionPoints,
          s.totalPoints,
        ]
  );

  const csv = buildCsv(headers, rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName || "point-table"}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportStandingsPdf(
  title: string,
  subtitle: string,
  standings: StandingEntry[],
  mode: "match" | "overall"
) {
  const doc = new jsPDF({ orientation: "landscape" });

  doc.setFillColor(10, 11, 15);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 30, "F");

  doc.setTextColor(0, 255, 136);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("SCRIMFORGE", 14, 14);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(title, 14, 22);

  doc.setTextColor(180, 190, 210);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(subtitle, doc.internal.pageSize.getWidth() - 14, 22, {
    align: "right",
  });

  const head =
    mode === "match"
      ? [
          [
            "Rank",
            "Team",
            "Tag",
            "Booyah",
            "Placement",
            "Kills",
            "Kill Pts",
            "Bonus",
            "Total",
          ],
        ]
      : [
          [
            "Rank",
            "Team",
            "Tag",
            "Matches",
            "Booyahs",
            "Kills",
            "Place Pts",
            "Kill Pts",
            "Total Pts",
          ],
        ];

  const body = standings.map((s) =>
    mode === "match"
      ? [
          `#${s.rank}`,
          s.teamName,
          s.teamTag,
          s.booyahs > 0 ? "YES" : "—",
          s.placement ?? (s.participationStatus?.toUpperCase() || "—"),
          s.kills,
          s.killPoints,
          s.bonusPoints - s.deductionPoints,
          s.totalPoints,
        ]
      : [
          `#${s.rank}`,
          s.teamName,
          s.teamTag,
          s.matches,
          s.booyahs,
          s.kills,
          s.placementPoints,
          s.killPoints,
          s.totalPoints,
        ]
  );

  autoTable(doc, {
    startY: 36,
    head,
    body,
    theme: "grid",
    headStyles: {
      fillColor: [18, 24, 38],
      textColor: [0, 255, 136],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250],
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
  });

  const safeName = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  doc.save(`${safeName || "point-table"}.pdf`);
}

