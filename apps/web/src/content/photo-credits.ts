/**
 * Documentary photographs from Wikimedia Commons, with the attribution each licence requires.
 *
 * Every file in /public/images/photos was downloaded from the `sourceUrl` page, resized to at most
 * 2000 px on the long edge and re-encoded as JPEG (quality ~80). No other edits were made.
 *
 * CC BY / CC BY-SA photos must be credited wherever they appear (author, licence with link, source).
 * Rendering `author`, `license` -> `licenseUrl` and `sourceUrl` in a caption or a credits page meets
 * that. CC BY-SA also means any edited version of a photo (crop, colour grade, overlay baked into
 * the file) has to be shared under CC BY-SA too. CSS cropping or overlays at display time do not
 * change the file, so they are fine.
 */

export interface PhotoCredit {
  file: string;
  subject: string;
  alt: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  width: number;
  height: number;
}

export const photoCredits: PhotoCredit[] = [
  {
    file: "/images/photos/coffee-cherries-branch.jpg",
    subject: "cherries",
    alt: "Clusters of coffee cherries on a branch in Uganda, most ripened to deep red with a few still green or yellow, against a soft green background.",
    title: "Ripe Ugandan coffee 19",
    author: "Denis kasozi",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Ripe_Ugandan_coffee_19.jpg",
    width: 2000,
    height: 1333,
  },
  {
    file: "/images/photos/farmer-hand-picking-cherries.jpg",
    subject: "picking",
    alt: "Close-up of a farmer's hand picking ripe red coffee cherries from a branch that still carries many green, unripe cherries, Uganda.",
    title: "Coffee farmer during harvesting time",
    author: "Jameswasswa",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Coffee_farmer_during_harvesting_time.jpg",
    width: 2000,
    height: 1333,
  },
  {
    file: "/images/photos/women-sorting-parchment-rwenzori.jpg",
    subject: "picking-2",
    alt: "Dozens of women sit on tarpaulins and sacks hand-sorting parchment coffee in front of a yellow-walled store with red doors, on the slopes of the Rwenzori Mountains, western Uganda.",
    title: "Women sorting parchment coffee on Mt. Rwenzori",
    author: "KBarigye",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Women_sorting_parchment_coffee_on_Mt._Rwenzori.jpg",
    width: 2000,
    height: 1333,
  },
  {
    file: "/images/photos/drying-cherries-raised-bed-kasese.jpg",
    subject: "drying",
    alt: "Two women spread red coffee cherries across a raised wooden drying bed with wire mesh, one carrying a baby on her back, next to a purple bucket; Kasese District, western Uganda.",
    title: "Women drying coffee",
    author: "PHILIP ASEDRI DRADRIO",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Women_drying_coffee.jpg",
    width: 2000,
    height: 1500,
  },
  {
    file: "/images/photos/rwenzori-mountains-fort-portal.jpg",
    subject: "landscape",
    alt: "Morning haze over green farmland and trees on the Rift Valley floor, with the ridges of the Rwenzori Mountains rising behind, a few kilometres south of Fort Portal, western Uganda.",
    title: "Rwenzori mountains FP",
    author: "Ingo Wölbern",
    license: "Public domain",
    licenseUrl: "https://commons.wikimedia.org/wiki/Template:PD-self",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Rwenzori_mountains_FP.jpg",
    width: 2000,
    height: 1500,
  },
  {
    file: "/images/photos/crater-lakes-fort-portal.jpg",
    subject: "landscape-2",
    alt: "Hilltop view over two crater lakes, small farms, banana gardens and scattered houses near Fort Portal, with the Rwenzori range on the horizon.",
    title: "Crater Lakes of Fort Portal 01",
    author: "Fiktube",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Crater_Lakes_of_Fort_Portal_01.jpg",
    width: 2000,
    height: 1333,
  },
  {
    file: "/images/photos/green-beans-woven-basket.jpg",
    subject: "green-beans",
    alt: "A woven basket full of pale green, unroasted coffee beans, with a metal spoon of medium-roasted beans held above them for comparison, at a roastery in Uganda.",
    title: "A look at roasted and fresh coffee beans",
    author: "Jameswasswa",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_look_at_roasted_and_fresh_coffee_beans.jpg",
    width: 2000,
    height: 1293,
  },
  {
    file: "/images/photos/roasted-beans-closeup.jpg",
    subject: "roasted-beans",
    alt: "Frame-filling close-up of medium-roasted coffee beans with visible centre cuts, at a roastery in Uganda.",
    title: "Closer look at our roasted coffee beans",
    author: "Jameswasswa",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Closer_look_at_our_roasted_coffee_beans.jpg",
    width: 2000,
    height: 1333,
  },
  {
    file: "/images/photos/roaster-checking-roast.jpg",
    subject: "roasting",
    alt: "A roaster in a white coat and cap pulls the sample trier on a small drum coffee roaster to check the beans, with the round cooling tray below, at a roastery in Uganda.",
    title: "A worker at the roastery checks on the progress of coffee beans in the roasting machine",
    author: "Jameswasswa",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_worker_at_the_roastery_checks_on_the_progress_of_coffee_beans_in_the_roasting_machine.jpg",
    width: 2000,
    height: 1333,
  },
  {
    file: "/images/photos/pour-over-brewing.jpg",
    subject: "cup",
    alt: "Overhead view of hot water poured from a copper kettle into a pour-over dripper, beside a jar of ground coffee, a scoop, a white cup and saucer and an empty glass carafe on a pale wooden table.",
    title: "Manual drip (pour-over) coffee",
    author: "Kim Sanso",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Manual_drip_(pour-over)_coffee.jpg",
    width: 2000,
    height: 1330,
  },
  {
    file: "/images/photos/coffee-seedling-planting-hole.jpg",
    subject: "seedlings",
    alt: "A young coffee seedling with a few glossy leaves, set in a freshly dug planting hole in brown soil, Uganda.",
    title: "Coffee seedlings ready for planting 07",
    author: "Geossegawa",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Coffee_seedlings_ready_for_planting_07.jpg",
    width: 2000,
    height: 1505,
  },
  {
    file: "/images/photos/coffee-under-shade-trees.jpg",
    subject: "shade",
    alt: "Dense coffee bushes growing under tall shade trees and banana plants beside a dirt footpath in Nkoaranga, on the slopes of Mount Meru, Tanzania.",
    title: "Coffee plant - Nkoaranga (Tanzania)",
    author: "Harald Ulver",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Coffee_plant_-_Nkoaranga_(Tanzania).jpg",
    width: 2000,
    height: 1332,
  },
];

export const photo = (subject: string) => photoCredits.find((p) => p.subject === subject);
