// Generated from the plan — the page „anmeldung“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { DesignedDisplay } from '@/components/public/DesignedDisplay';
import { PAGE_BLOCKS } from '@/config/designs';
import { useAnmeldungPage } from '@/lib/journey/pages/Anmeldung';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry, display: DesignedDisplay } as unknown as BlockDrawers;

export default function Anmeldung() {
  return <DesignedPage slug="anmeldung" blocks={PAGE_BLOCKS['anmeldung']} page={useAnmeldungPage()} draw={DRAW} />;
}
