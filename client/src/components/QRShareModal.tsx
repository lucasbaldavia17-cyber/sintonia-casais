import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Share2, Wifi, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { NetworkInfoResponse } from '@shared/types';
import { keyStyle } from '../lib/theme';

interface Props {
  open: boolean;
  onClose: () => void;
  roomCode: string;
}

export function QRShareModal({ open, onClose, roomCode }: Props) {
  const [shareUrl, setShareUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [isLan, setIsLan] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const resolveUrl = async () => {
      const origin = window.location.origin;
      const isLocalhost =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

      let baseUrl = origin;
      let usingLan = false;

      if (isLocalhost) {
        try {
          const res = await fetch('/api/network-info');
          if (res.ok) {
            const info = (await res.json()) as NetworkInfoResponse;
            if (info.lanUrls && info.lanUrls.length > 0) {
              baseUrl = info.lanUrls[0];
              usingLan = true;
            }
          }
        } catch {
          // fallback para origin atual
        }
      }

      const finalUrl = `${baseUrl}/?room=${encodeURIComponent(roomCode)}`;
      if (cancelled) return;
      setShareUrl(finalUrl);
      setIsLan(usingLan);

      try {
        const data = await QRCode.toDataURL(finalUrl, {
          width: 240,
          margin: 2,
          color: { dark: '#1A130D', light: '#F8F1DF' },
        });
        if (!cancelled) setQrDataUrl(data);
      } catch {
        // ignore
      }
    };

    resolveUrl();
    return () => {
      cancelled = true;
    };
  }, [open, roomCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Sintonia — a rádio dos casais',
          text: `Sintonize no canal ${roomCode}!`,
          url: shareUrl,
        });
      } catch {
        // cancelled
      }
    } else {
      handleCopy();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="faceplate screws w-full max-w-sm p-5 pt-7 text-center"
          >
            <button
              onClick={onClose}
              className="key key-sm absolute top-3 right-3 p-1.5"
              style={keyStyle('#E8DCC0')}
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="engrave block">Convide a galera</span>
            <h3 className="t-wide text-2xl uppercase leading-none mt-1 mb-3">Sintonize aqui</h3>

            <div className="lcd inline-flex items-center gap-3 px-4 py-2 mb-3">
              <span className="t-mono text-[10px] opacity-70">CANAL</span>
              <span className="t-mono text-2xl tracking-[0.25em]">{roomCode}</span>
            </div>

            {qrDataUrl && (
              <div
                className="rounded-2xl p-2 inline-block mb-3"
                style={{
                  background: '#F8F1DF',
                  boxShadow: 'inset 0 2px 6px rgba(80,55,20,.4), 0 0 0 1.5px #1A130D',
                }}
              >
                <img src={qrDataUrl} alt="QR Code da sala" className="w-44 h-44 block rounded-lg" />
              </div>
            )}

            {isLan && (
              <div className="flex items-center justify-center gap-1.5 text-[#1E7F5C] text-xs font-bold mb-2">
                <Wifi className="w-3.5 h-3.5" />
                <span>Conecte os celulares no mesmo Wi-Fi</span>
              </div>
            )}

            <div
              className="t-mono text-[10.5px] break-all rounded-lg px-3 py-2 mb-3 text-[#3d3124]"
              style={{ background: '#DCCFB2', boxShadow: 'inset 0 2px 4px rgba(80,55,20,.4)' }}
            >
              {shareUrl}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleCopy}
                className="key key-sm py-2.5 text-xs"
                style={keyStyle('#E8DCC0')}
              >
                {copied ? <Check className="w-4 h-4 text-[#1E7F5C]" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiado!' : 'Copiar link'}
              </button>
              <button
                onClick={handleShare}
                className="key key-sm py-2.5 text-xs"
                style={keyStyle('#E5472B')}
              >
                <Share2 className="w-4 h-4" />
                Enviar
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
