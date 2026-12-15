import { useEffect, useRef, useState } from 'react';
import { Download, Link, Share2 } from 'lucide-react';
import DetailDialog from './DetailDialog';
import ShareCard from './ShareCard';
import { buildCityShareUrl, captureShareCard } from '../utils/shareUtils';

export default function SharePanel({ data, tempUnit, mood, onClose }) {
  const posterRef = useRef(null);
  const [image, setImage] = useState(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const [sharing, setSharing] = useState(false);
  const { location } = data;
  const url = buildCityShareUrl(location);
  const link = url?.href;
  const fileName = `${location.name.replace(/[\\/:*?"<>|]/g, '-').trim() || 'Nimbus'}-weather.png`;

  useEffect(() => {
    let disposed = false;
    let objectUrl;
    const poster = posterRef.current;
    // Defer capture so an immediate unmount can cancel before rasterization.
    const frame = requestAnimationFrame(async () => {
      try {
        const blob = await captureShareCard(poster);
        if (disposed) return;
        objectUrl = URL.createObjectURL(blob);
        setImage({ file: new File([blob], fileName, { type: 'image/png' }), url: objectUrl });
      } catch {
        if (!disposed) setImageFailed(true);
      }
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileName]);

  const payload = image && {
    files: [image.file],
    title: `${location.name} weather · Nimbus`,
    ...(link ? { text: `Live weather for ${location.name}`, url: link } : {}),
  };
  const canShare = payload && navigator.share && navigator.canShare?.(payload);

  async function share() {
    setNotice('');
    setSharing(true);
    try {
      await navigator.share(payload);
    } catch (error) {
      if (error.name !== 'AbortError') setNotice('Couldn’t share directly. Save the image and copy the city link.');
    } finally {
      setSharing(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice('City link copied.');
    } catch {
      setNotice('Select the city link to copy it.');
    }
  }

  return (
    <DetailDialog title="Share weather" closeLabel="Close share" contentLabel="Weather image and city link" onClose={onClose}>
      <div className="share-layout">
        <ShareCard ref={posterRef} data={data} tempUnit={tempUnit} mood={mood} domain={url?.host ?? 'Nimbus'} />
        <div className="share-preview">
          {image ? <img src={image.url} alt={`Weather card for ${location.name}`} /> : (
            <p role="status">{imageFailed ? 'Couldn’t create the image.' : 'Preparing image…'}</p>
          )}
        </div>
        <div className="share-controls">
          <h3>{location.name}</h3>
          <p>Post the image to WhatsApp Status, then paste the city link into the caption or a separate text status.</p>
          <div className="share-actions">
            {canShare && <button type="button" className="share-action share-action-primary" onClick={share} disabled={sharing}><Share2 size={17} aria-hidden="true" /> Share image</button>}
            {image && <a className="share-action" href={image.url} download={fileName}><Download size={17} aria-hidden="true" /> Save image</a>}
            {link && <button type="button" className="share-action" onClick={copyLink}><Link size={17} aria-hidden="true" /> Copy city link</button>}
          </div>
          {link && (
            <label className="share-link">
              City link
              <input readOnly value={link} onFocus={(event) => event.currentTarget.select()} />
            </label>
          )}
          <p role="status">{notice}</p>
        </div>
      </div>
    </DetailDialog>
  );
}
