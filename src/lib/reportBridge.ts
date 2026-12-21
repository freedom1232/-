/**
 * A narrow, renderer-local bridge between the report's editable title and
 * standfirst and the assistant drawer. The report registers it while mounted;
 * the assistant only reads or patches it after the reader accepts a proposal.
 */
export type ReportDraftSnapshot = {
  title: string;
  standfirst: string;
  dirtyTitle: boolean;
  dirtyStandfirst: boolean;
};

export type ReportDraftPatch = {
  title?: string;
  standfirst?: string;
};

type ReportDraftBridge = {
  getDraft: () => ReportDraftSnapshot;
  applyPatch: (patch: ReportDraftPatch) => void;
};

let currentBridge: ReportDraftBridge | null = null;

export function registerReportBridge(bridge: ReportDraftBridge) {
  currentBridge = bridge;
  return () => {
    if (currentBridge === bridge) currentBridge = null;
  };
}

export function getReportBridge() {
  return currentBridge;
}
