
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

export type LayoutType = 'solo' | 'split' | 'quad' | 'niner' | 'mosaic';

export interface Artifact {
  id: string;
  slotIndex: number;
  styleName: string;
  html: string;
  status: 'streaming' | 'complete' | 'error';
}

export interface Session {
    id: string;
    prompt: string;
    timestamp: number;
    layout: LayoutType;
    artifacts: Artifact[];
}

export interface ComponentVariation { name: string; html: string; }
export interface LayoutOption { name: string; type: LayoutType; icon: React.ReactNode; }
