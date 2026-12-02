/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hermesDesktop', {
  isDesktop: true,
  getInstalledModules: () => {
    try {
      return ipcRenderer.sendSync('hermes:get-installed-modules-sync');
    } catch {
      return {
        core: true,
        postprocess: true,
        agente_jesus: true,
      };
    }
  },
  readActivation: () => {
    try {
      return ipcRenderer.sendSync('hermes:read-activation-sync');
    } catch {
      return null;
    }
  },
  writeActivation: (payload) => {
    try {
      return Boolean(ipcRenderer.sendSync('hermes:write-activation-sync', payload));
    } catch {
      return false;
    }
  },
});
