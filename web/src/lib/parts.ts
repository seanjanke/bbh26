/**
 * Plain-words cards for the parts F13 names in a chest X-Ray. F13's names vary from film to film ("rib",
 * "first rib", "thoracic vertebra", ...), so each name is matched to one of a few kinds.
 */
export type Kind =
  | 'lung' | 'heart' | 'spine' | 'rib' | 'cartilage' | 'collarbone' | 'shoulder-blade' | 'arm' | 'breastbone' | 'diaphragm' | 'other'
export type Side = 'right' | 'left' | 'middle'

export function kindOf(part: string): Kind {
  if (/lung/.test(part)) return 'lung'
  if (/heart|cardiac/.test(part)) return 'heart'
  if (/vertebra|disc|sacrum|spine/.test(part)) return 'spine'
  if (/cartilage/.test(part)) return 'cartilage'
  if (/rib/.test(part)) return 'rib'
  if (/clavicle/.test(part)) return 'collarbone'
  if (/scapula/.test(part)) return 'shoulder-blade'
  if (/humerus|shoulder/.test(part)) return 'arm'
  if (/sternum|manubrium/.test(part)) return 'breastbone'
  if (/diaphragm/.test(part)) return 'diaphragm'
  return 'other'
}

/** Kinds that come in pairs get a side; patient right is image left on a frontal X-Ray. */
const PAIRED: Kind[] = ['lung', 'rib', 'cartilage', 'collarbone', 'shoulder-blade', 'arm', 'diaphragm']

export function card(kind: Kind, side: Side, part: string): { title: string; text: string } {
  const your = PAIRED.includes(kind) && side !== 'middle' ? `Your ${side} ` : 'Your '
  switch (kind) {
    case 'lung':
      return {
        title: `${your}lung`,
        text: `Healthy lung looks dark on an X-Ray, because air lets the rays straight through. White or cloudy patches mean something denser is in the way, such as fluid or inflammation. It shows on the ${side === 'right' ? 'left' : 'right'} of the image because an X-Ray is viewed as if you were facing the doctor.`,
      }
    case 'heart':
      return { title: 'Your heart', text: 'The pale shadow in the middle, a little to your left. Doctors check its outline and that it is no wider than about half of your chest.' }
    case 'spine':
      return { title: 'Your spine', text: 'The column of vertebrae down the middle, partly hidden behind the heart. On a chest X-Ray it mostly shows that the picture was taken straight.' }
    case 'rib':
      return { title: side === 'middle' ? 'A rib' : `A rib on your ${side}`, text: 'Twelve pairs of ribs curve around your chest and protect the lungs and heart. Bone stops most of the rays, so ribs show up bright.' }
    case 'cartilage':
      return { title: 'Rib cartilage', text: 'The front ends of the ribs are cartilage, which joins them to the breastbone. It is softer than bone, so it often shows only faintly.' }
    case 'collarbone':
      return { title: `${your}collarbone`, text: 'It runs from the breastbone to the shoulder, just above the top of the lung.' }
    case 'shoulder-blade':
      return { title: `${your}shoulder blade`, text: 'It sits on your back. For a chest X-Ray you are asked to roll your shoulders forward, which moves it out of the way of the lungs.' }
    case 'arm':
      return { title: `${your}upper arm`, text: 'The top of the upper arm bone, at the edge of the picture. It is not what a chest X-Ray is about.' }
    case 'breastbone':
      return { title: 'Your breastbone', text: 'It sits at the front of your chest, where the ribs meet. On a front-on X-Ray it lies over the spine, so it is hard to see.' }
    case 'diaphragm':
      return { title: `${your}diaphragm`, text: 'The dome-shaped muscle under the lungs that you breathe with. Its edge should be a clean, sharp curve.' }
    default:
      return { title: part ? part[0].toUpperCase() + part.slice(1) : 'Part of your chest', text: 'F13 found and named this part of your X-Ray.' }
  }
}
