import { bookBySlug } from '../data/books.js';
import { LAYER_KINDS, TIERS, layerRef } from '../data/layers.js';

// A dotted band in the reader where a later layer starts (or a thin line where it ends). Never a confidence
// color: it says plainly that every copy has the text.
export default function LayerBand({ layer, end }) {
  const name = bookBySlug(layer.ref[0]).name;
  const where = layerRef(layer, name);
  if (end) return <p className="ly-end" lang="en"><span>End of {where}</span></p>;
  const cont = layer.startsAt == null;
  return (
    <div className="ly-band" lang="en">
      <span className="ly-what">
        {layer.kind === 'older'
          ? <><b>Quoted, older than the book</b> · {where}{cont ? ' (continued)' : ''}</>
          : <><b>In every copy</b> · argued to be a later layer: {where}{cont ? ' (continued)' : ''}</>}
      </span>
      <span className={`ly-tier t-${layer.tier}`}>{TIERS[layer.tier].label}</span>
      <span className="sr-only">{LAYER_KINDS[layer.kind].label}</span>
    </div>
  );
}
