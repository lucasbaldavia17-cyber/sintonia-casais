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
            dark: '#181311',
            light: '#FFFDF7',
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
          title: 'Sintonia — Jogo de Cartas',
          text: `Entre na nossa mesa! Código: ${roomCode}`,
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181311]/70 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, rotate: -1 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.92, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="card-surface w-full max-w-sm rounded-3xl p-5 text-center relative"
          >
            <button
              onClick={onClose}
              className="absolute top-3.5 right-3.5 p-2 rounded-xl bg-[#F5EFE4] border-2 border-[#181311] text-[#181311] cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-editorial text-2xl font-black mb-0.5 text-[#181311]">
              Chame pra Mesa
            </h3>
            <p className="text-[#5C524B] text-xs font-medium mb-3">
              Aponte a câmera ou compartilhe o link
            </p>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#F4A21D] border-2 border-[#181311] shadow-[2px_2px_0_#181311] text-[#181311] text-xs font-extrabold mb-3">
              <span>MESA:</span>
              <span className="font-mono-num text-lg tracking-widest">{roomCode}</span>
            </div>

            {qrDataUrl && (
              <div className="bg-[#FFFDF7] border-[2.5px] border-[#181311] rounded-2xl p-2 inline-block shadow-[4px_4px_0_#181311] mb-3">
                <img src={qrDataUrl} alt="QR Code da sala" className="w-44 h-44 block" />
              </div>
            )}

            {isLan && (
              <div className="flex items-center justify-center gap-1.5 text-[#15803D] text-xs font-bold mb-2">
                <Wifi className="w-3.5 h-3.5" />
                <span>Conecte os celulares no mesmo Wi-Fi</span>
              </div>
            )}

            <div className="bg-[#F5EFE4] border-2 border-dashed border-[#181311] rounded-xl px-3 py-2 text-[11px] font-mono-num text-[#181311] break-all mb-3">
              {shareUrl}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={handleCopy}
                className="btn-tactile flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#F5EFE4] text-[#181311] font-extrabold text-xs cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiado!' : 'Copiar Link'}
              </button>
              <button
                onClick={handleShare}
                className="btn-tactile flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#E63946] text-[#FFFDF7] font-extrabold text-xs cursor-pointer"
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
