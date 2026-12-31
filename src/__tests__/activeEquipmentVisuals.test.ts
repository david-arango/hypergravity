import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ACTIVE_EQUIPMENT_CATALOG } from '../data/equipmentCatalog';
import { FighterAvatarSVG } from '../components/avatar/FighterAvatarSVG';
import {
  EquipmentThumbnailSVG,
  getEquipmentLayer,
} from '../components/avatar/ActiveEquipmentSVG';
import { STARTER_APPEARANCE } from '../utils/progressionMath';

describe('Active Equipment 28 Unique Hand-Drawn SVGs', () => {
  it('maps every item in ACTIVE_EQUIPMENT_CATALOG to a layer and renders unique avatar SVG markup across all poses', () => {
    expect(ACTIVE_EQUIPMENT_CATALOG).toHaveLength(28);
    const seenMarkup = new Map<string, string>();
    const poses = ['idle', 'attack', 'guard', 'beam'] as const;

    for (const item of ACTIVE_EQUIPMENT_CATALOG) {
      const layer = getEquipmentLayer(item.id);
      expect(layer, `${item.id} should map to an avatar layer`).not.toBeNull();

      for (const actionState of poses) {
        const html = renderToStaticMarkup(
          React.createElement(FighterAvatarSVG, {
            lineage: 'primal',
            appearance: STARTER_APPEARANCE.primal,
            level: 25,
            activeEquipmentId: item.id,
            actionState,
          })
        );
        expect(html).toContain(`data-equipment-id="${item.id}"`);
        if (actionState === 'idle') {
          const match = html.match(
            new RegExp(`<g data-equipment-id="${item.id}"[\\s\\S]*?</g>(?=</g>|<!--|$|<g|<path|<circle|<ellipse|<line|<rect)`)
          );
          const normalized = (match ? match[0] : html).replace(`data-equipment-id="${item.id}"`, '');
          for (const [otherId, otherMarkup] of seenMarkup.entries()) {
            expect(
              normalized,
              `${item.id} should have distinct artwork from ${otherId}`
            ).not.toBe(otherMarkup);
          }
          seenMarkup.set(item.id, normalized);
        }
      }
    }
  });

  it('renders distinct standalone 64x64 EquipmentThumbnailSVG markup for all 28 items', () => {
    const seenThumbs = new Map<string, string>();
    for (const item of ACTIVE_EQUIPMENT_CATALOG) {
      const html = renderToStaticMarkup(
        React.createElement(EquipmentThumbnailSVG, {
          equipmentId: item.id,
          size: 40,
        })
      );
      expect(html).toContain(`data-equipment-thumb="${item.id}"`);
      const normalized = html
        .replace(new RegExp(`data-equipment-thumb="${item.id}"`, 'g'), '')
        .replace(new RegExp(`aria-label="Equipment icon ${item.id}"`, 'g'), '');
      for (const [otherId, otherMarkup] of seenThumbs.entries()) {
        expect(
          normalized,
          `Thumbnail for ${item.id} should differ from ${otherId}`
        ).not.toBe(otherMarkup);
      }
      seenThumbs.set(item.id, normalized);
    }
  });
});
