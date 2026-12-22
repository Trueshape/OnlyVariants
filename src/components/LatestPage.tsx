import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Variant } from '../types/variant';
import type { Facet } from '../utils/listFilters';
import { LIST_ICONS, useListActions } from '../hooks/useListActions';
import VariantCard from './VariantCard';
import LightboxHost from './LightboxHost';
import { openLightbox } from './lightboxStore';
import '../styles/VariantsList.css';
import '../styles/LatestPage.css';

interface LatestPageProps {
  cards: Variant[];
  ownedIds: Set<string>;
  onSeen: () => void;
  onFilter: (facet: Facet, value: string) => void;
}

export default function LatestPage({ cards, ownedIds, onSeen, onFilter }: LatestPageProps) {
  const navigate = useNavigate();
  useEffect(onSeen, [onSeen]);
  const zoom = useCallback((variant: Variant) => openLightbox(cards, cards.indexOf(variant)), [cards]);

  return (
    <div className="variants-list-container">
      <h1 className="sr-only">Latest</h1>
      <div className="variants-grid">
        {cards.map((variant) => (
          <div key={variant.id} className="latest-card">
            <VariantCard variant={variant} isOwned={ownedIds.has(variant.id)} onZoom={zoom} activeViewId="upcoming" />
            <ListButtons variant={variant} isOwned={ownedIds.has(variant.id)} />
          </div>
        ))}
      </div>
      <LightboxHost
        onFilter={(facet, value) => {
          onFilter(facet, value);
          navigate('/');
        }}
      />
    </div>
  );
}

function ListButtons({ variant, isOwned }: { variant: Variant; isOwned: boolean }) {
  return (
    <div className="latest-lists" role="group" aria-label={`Lists for ${variant.cardName}`}>
      {useListActions(variant, isOwned).map(({ key, label, icon, checked, disabled, onSelect }) => {
        const Icon = LIST_ICONS[icon];
        return (
          <button
            key={key}
            type="button"
            className={`latest-list cm-${icon}`}
            title={label}
            aria-label={label}
            aria-pressed={checked}
            disabled={disabled}
            onClick={onSelect}
          >
            <Icon className={checked ? 'cm-icon' : undefined} fill={checked ? 'currentColor' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}
