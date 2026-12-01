'use client';

import { useEffect, useRef } from 'react';
import Script from 'next/script';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface Props {
  slot: string;
  className?: string;
}

const AD_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

/**
 * Emplacement publicitaire non intrusif.
 * Principes : jamais de popup, interstitiel, ni de pub autoplay sonore ;
 * slot réservé en hauteur (pas de décalage de mise en page), placé sous le
 * contenu, jamais dans le lecteur audio ni dans les pages d'écoute.
 * Rend `null` tant qu'aucun identifiant pub n'est configuré.
 */
export default function AdSlot({ slot, className = '' }: Props) {
  const pushed = useRef(false);

  useEffect(() => {
    if (!AD_CLIENT || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {}
  }, []);

  if (!AD_CLIENT) return null;

  return (
    <aside aria-label="Publicité" className={`mx-auto w-full max-w-4xl px-1 ${className}`}>
      <p className="mb-1 text-[10px] uppercase tracking-widest text-muted/60">Publicité</p>
      <div className="flex min-h-[90px] items-center justify-center overflow-hidden rounded-xl border border-line/60 bg-surface/50">
        <ins
          className="adsbygoogle block w-full"
          style={{ display: 'block', minHeight: 90 }}
          data-ad-client={AD_CLIENT}
          data-ad-slot={slot}
          data-ad-format="horizontal"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}

export function AdsLoader() {
  if (!AD_CLIENT) return null;
  return (
    <Script
      id="adsense"
      async
      strategy="lazyOnload"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CLIENT}`}
      crossOrigin="anonymous"
    />
  );
}
