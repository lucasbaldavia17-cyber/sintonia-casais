import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Share2, Wifi, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { NetworkInfoResponse } from '@shared/types';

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
          color: {
            dark: '#0B0D17',
            light: '#FFFFFF',
          },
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
          title: 'Sintonia de Casais',
          text: `Entre na nossa sala! Código: ${roomCode}`,
          url: shareUrl,
        });
      } catch {
        // user cancelled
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-card w-full max-w-sm rounded-3xl p-6 text-center relative"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-slate-300 hover:bg-white/20 cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display text-2xl font-extrabold mb-1">Convidar Amigos</h3>
            <p className="text-slate-300 text-sm mb-4">
              Escaneie com a câmera do celular ou envie o link
            </p>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/20 border border-pink-400/40 text-pink-200 text-xs font-bold mb-4">
              <span>CÓDIGO:</span>
              <span className="font-display text-lg tracking-widest text-white">{roomCode}</span>
            </div>

            {qrDataUrl && (
              <div className="bg-white rounded-2xl p-3 inline-block shadow-xl mb-4">
                <img src={qrDataUrl} alt="QR Code da sala" className="w-48 h-48 block" />
              </div>
            )}

            {isLan && (
              <div className="flex items-center justify-center gap-1.5 text-emerald-300 text-xs mb-3">
                <Wifi className="w-3.5 h-3.5" />
                <span>Conecte os celulares no mesmo Wi-Fi</span>
              </div>
            )}

            <div className="bg-black/35 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300 break-all mb-4">
              {shareUrl}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={handleCopy}
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/10 hover:bg-white/15 font-bold text-sm cursor-pointer active:scale-95 transition"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiado!' : 'Copiar Link'}
              </button>
              <button
                onClick={handleShare}
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 font-bold text-sm cursor-pointer active:scale-95 transition"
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
