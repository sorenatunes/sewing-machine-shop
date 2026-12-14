export const LANGUAGES = ['nl', 'de', 'en'];
const LOCALES = { nl: 'nl-NL', de: 'de-DE', en: 'en-GB' };

// Each entry is [Dutch, German, English].
const STRINGS = {
  'nav.collection': ['Collectie', 'Kollektion', 'Collection'],
  'nav.order': ['Bestellen', 'Bestellen', 'Order'],
  'nav.myOrders': ['Mijn bestellingen', 'Meine Bestellungen', 'My orders'],
  'nav.admin': ['Beheer', 'Verwaltung', 'Admin'],
  'nav.login': ['Inloggen', 'Anmelden', 'Log in'],
  'nav.logout': ['Uitloggen', 'Abmelden', 'Log out'],
  'nav.language': ['Taal', 'Sprache', 'Language'],

  'home.title': ['Naaimachines zoals vroeger', 'Nähmaschinen wie früher', 'Sewing machines, the old way'],
  'home.lead': [
    'Klassieke modellen in de kleur die jij kiest. Bekijk je machine rondom in 3D voordat je bestelt.',
    'Klassische Modelle in deiner Wunschfarbe. Sieh dir deine Maschine vor der Bestellung rundum in 3D an.',
    'Classic models in the colour you choose. See your machine from every side in 3D before you order.',
  ],
  'home.configure': ['Kleur kiezen in 3D', 'Farbe in 3D wählen', 'Choose colour in 3D'],
  'home.from': ['Model uit {year}', 'Modell von {year}', 'Model from {year}'],

  'model.amalia.kind': ['Handslingermachine', 'Handkurbelmaschine', 'Hand-crank machine'],
  'model.amalia.text': [
    'Compacte tafelmachine met houten voet. Je draait zelf aan de slinger, stroom is niet nodig.',
    'Kompakte Tischmaschine mit Holzsockel. Du drehst die Kurbel selbst, ganz ohne Strom.',
    'Compact table machine on a wooden base. You turn the crank yourself, no electricity needed.',
  ],
  'model.wilhelmina.kind': ['Trapnaaimachine', 'Tretnähmaschine', 'Treadle machine'],
  'model.wilhelmina.text': [
    'Met gietijzeren onderstel, trapplank, vliegwiel en een houten tafel met laden.',
    'Mit gusseisernem Gestell, Trittbrett, Schwungrad und Holztisch mit Schubladen.',
    'With cast-iron stand, treadle plate, flywheel and a wooden table with drawers.',
  ],
  'model.marlene.kind': ['Elektrische machine', 'Elektrische Maschine', 'Electric machine'],
  'model.marlene.text': [
    'Gestroomlijnd ontwerp uit de jaren vijftig, met motor, voetpedaal en steekkeuzeknop.',
    'Stromlinienform der Fünfzigerjahre mit Motor, Fußanlasser und Stichwähler.',
    'Streamlined 1950s design with motor, foot pedal and stitch selector.',
  ],

  'config.color': ['Kleur van de machine', 'Farbe der Maschine', 'Machine colour'],
  'config.custom': ['Eigen kleur', 'Eigene Farbe', 'Your own colour'],
  'config.trim': ['Kleur van de versiering', 'Farbe der Verzierung', 'Decoration colour'],
  'config.model': ['Model', 'Modell', 'Model'],
  'config.hint': ['Sleep om te draaien, scroll om te zoomen.', 'Ziehen zum Drehen, scrollen zum Zoomen.', 'Drag to rotate, scroll to zoom.'],
  'config.spin': ['Automatisch draaien', 'Automatisch drehen', 'Auto-rotate'],
  'config.order': ['Deze machine bestellen', 'Diese Maschine bestellen', 'Order this machine'],
  'config.adminNote': ['Als beheerder kun je niet bestellen.', 'Als Verwalter kannst du nicht bestellen.', 'Administrators cannot place orders.'],
  'config.noWebgl': [
    '3D-weergave is niet beschikbaar in deze browser.',
    'Die 3D-Ansicht ist in diesem Browser nicht verfügbar.',
    '3D view is not available in this browser.',
  ],

  'color.black': ['Zwart', 'Schwarz', 'Black'],
  'color.burgundy': ['Bordeauxrood', 'Bordeauxrot', 'Burgundy'],
  'color.green': ['Flessengroen', 'Flaschengrün', 'Bottle green'],
  'color.blue': ['Nachtblauw', 'Nachtblau', 'Midnight blue'],
  'color.cream': ['Crème', 'Creme', 'Cream'],
  'color.mint': ['Mintgroen', 'Mintgrün', 'Mint'],
  'color.rose': ['Oudroze', 'Altrosa', 'Dusty rose'],
  'trim.gold': ['Goud', 'Gold', 'Gold'],
  'trim.silver': ['Zilver', 'Silber', 'Silver'],
  'trim.copper': ['Koper', 'Kupfer', 'Copper'],

  'auth.loginTitle': ['Inloggen', 'Anmelden', 'Log in'],
  'auth.registerTitle': ['Account aanmaken', 'Konto erstellen', 'Create account'],
  'auth.name': ['Naam', 'Name', 'Name'],
  'auth.email': ['E-mailadres', 'E-Mail-Adresse', 'Email address'],
  'auth.password': ['Wachtwoord', 'Passwort', 'Password'],
  'auth.passwordHint': ['Minimaal 8 tekens', 'Mindestens 8 Zeichen', 'At least 8 characters'],
  'auth.noAccount': ['Nog geen account?', 'Noch kein Konto?', 'No account yet?'],
  'auth.haveAccount': ['Heb je al een account?', 'Schon ein Konto?', 'Already have an account?'],
  'auth.loginToOrder': ['Log in om je bestelling af te ronden.', 'Melde dich an, um die Bestellung abzuschließen.', 'Log in to complete your order.'],

  'order.title': ['Je bestelling', 'Deine Bestellung', 'Your order'],
  'order.empty': ['Je hebt nog geen machine gekozen.', 'Du hast noch keine Maschine ausgewählt.', 'You have not chosen a machine yet.'],
  'order.browse': ['Bekijk de collectie', 'Zur Kollektion', 'View the collection'],
  'order.change': ['Kleur wijzigen', 'Farbe ändern', 'Change colour'],
  'order.shipping': ['Bezorggegevens', 'Lieferangaben', 'Delivery details'],
  'order.phone': ['Telefoonnummer', 'Telefonnummer', 'Phone number'],
  'order.address': ['Straat en huisnummer', 'Straße und Hausnummer', 'Street and house number'],
  'order.postcode': ['Postcode', 'Postleitzahl', 'Postcode'],
  'order.city': ['Plaats', 'Ort', 'City'],
  'order.country': ['Land', 'Land', 'Country'],
  'order.note': ['Opmerking (optioneel)', 'Anmerkung (optional)', 'Note (optional)'],
  'order.quantity': ['Aantal', 'Anzahl', 'Quantity'],
  'order.unitPrice': ['Prijs per stuk', 'Einzelpreis', 'Unit price'],
  'order.total': ['Totaal', 'Gesamt', 'Total'],
  'order.invoice': [
    'Betaling op factuur. Er wordt online niets afgeschreven.',
    'Zahlung auf Rechnung. Online wird nichts abgebucht.',
    'Payment by invoice. Nothing is charged online.',
  ],
  'order.place': ['Bestelling plaatsen', 'Bestellung aufgeben', 'Place order'],
  'order.placed': ['Bedankt! Bestelling #{id} is geplaatst.', 'Danke! Bestellung #{id} ist eingegangen.', 'Thank you! Order #{id} has been placed.'],
  'orders.none': ['Je hebt nog geen bestellingen.', 'Du hast noch keine Bestellungen.', 'You have no orders yet.'],
  'orders.number': ['Bestelling', 'Bestellung', 'Order'],
  'orders.date': ['Datum', 'Datum', 'Date'],
  'orders.colors': ['Kleuren', 'Farben', 'Colours'],
  'orders.status': ['Status', 'Status', 'Status'],

  'status.new': ['Nieuw', 'Neu', 'New'],
  'status.processing': ['In behandeling', 'In Bearbeitung', 'Processing'],
  'status.shipped': ['Verzonden', 'Versendet', 'Shipped'],
  'status.delivered': ['Bezorgd', 'Zugestellt', 'Delivered'],
  'status.cancelled': ['Geannuleerd', 'Storniert', 'Cancelled'],

  'admin.title': ['Beheer', 'Verwaltung', 'Admin'],
  'admin.orders': ['Bestellingen', 'Bestellungen', 'Orders'],
  'admin.customers': ['Klanten', 'Kunden', 'Customers'],
  'admin.revenue': ['Omzet', 'Umsatz', 'Revenue'],
  'admin.open': ['Openstaand', 'Offen', 'Open'],
  'admin.customer': ['Klant', 'Kunde', 'Customer'],
  'admin.search': ['Zoeken…', 'Suchen…', 'Search…'],
  'admin.details': ['Details', 'Details', 'Details'],
  'admin.noResults': ['Niets gevonden.', 'Nichts gefunden.', 'Nothing found.'],
  'admin.orderCount': ['Bestellingen', 'Bestellungen', 'Orders'],
  'admin.spent': ['Besteed', 'Ausgegeben', 'Spent'],
  'admin.since': ['Klant sinds', 'Kunde seit', 'Customer since'],
  'admin.account': ['Account', 'Konto', 'Account'],
  'admin.orderedBy': ['Besteld door', 'Bestellt von', 'Ordered by'],
  'admin.orderLang': ['Taal van de klant', 'Sprache des Kunden', 'Customer language'],
  'admin.saved': ['Status opgeslagen.', 'Status gespeichert.', 'Status saved.'],
  'admin.back': ['Terug', 'Zurück', 'Back'],

  'error.invalid_input': ['Controleer de ingevulde gegevens.', 'Bitte prüfe deine Angaben.', 'Please check the details you entered.'],
  'error.invalid_email': ['Dit e-mailadres is niet geldig.', 'Diese E-Mail-Adresse ist ungültig.', 'This email address is not valid.'],
  'error.weak_password': ['Het wachtwoord moet minimaal 8 tekens hebben.', 'Das Passwort braucht mindestens 8 Zeichen.', 'The password needs at least 8 characters.'],
  'error.email_taken': ['Er bestaat al een account met dit e-mailadres.', 'Zu dieser E-Mail-Adresse gibt es schon ein Konto.', 'An account with this email address already exists.'],
  'error.wrong_credentials': ['E-mailadres of wachtwoord klopt niet.', 'E-Mail-Adresse oder Passwort ist falsch.', 'Email address or password is incorrect.'],
  'error.too_many_attempts': ['Te veel pogingen. Probeer het later opnieuw.', 'Zu viele Versuche. Bitte später erneut.', 'Too many attempts. Try again later.'],
  'error.login_required': ['Log eerst in.', 'Bitte melde dich zuerst an.', 'Please log in first.'],
  'error.forbidden': ['Je hebt geen toegang tot deze pagina.', 'Du hast keinen Zugriff auf diese Seite.', 'You do not have access to this page.'],
  'error.not_found': ['Niet gevonden.', 'Nicht gefunden.', 'Not found.'],
  'error.server_error': ['Er ging iets mis. Probeer het opnieuw.', 'Etwas ist schiefgelaufen. Bitte erneut versuchen.', 'Something went wrong. Please try again.'],

  'footer.text': ['Klassieke naaimachines, nieuw leven', 'Klassische Nähmaschinen, neu belebt', 'Classic sewing machines, brought back to life'],
  'footer.shop': ['Winkel', 'Shop', 'Shop'],
  'footer.account': ['Account', 'Konto', 'Account'],

  'nav.accessories': ['Accessoires', 'Zubehör', 'Accessories'],

  'hero.kicker': ['Cadeautip voor de feestdagen', 'Geschenktipp zu den Feiertagen', 'Gift idea for the holidays'],
  'hero.machines': ['Bekijk de machines', 'Maschinen ansehen', 'See the machines'],
  'hero.accessories': ['Naar de accessoires', 'Zum Zubehör', 'See accessories'],
  'usp.colour': ['Elke kleur die je wilt', 'Jede Farbe, die du willst', 'Any colour you like'],
  'usp.view': ['Rondom te bekijken in 3D', 'Rundum in 3D ansehen', 'See it all round in 3D'],
  'usp.invoice': ['Betalen op factuur', 'Zahlung auf Rechnung', 'Pay by invoice'],
  'usp.track': ['Volg je bestelling online', 'Bestellung online verfolgen', 'Follow your order online'],

  'model.amalia.story': [
    'Amalia is er voor wie het tempo graag zelf in de hand houdt. Elke draai aan de slinger is een paar steken: rustig, stil en precies. Je zet haar op de keukentafel en bergt haar na afloop weer op.',
    'Amalia ist für alle, die das Tempo selbst bestimmen möchten. Jede Kurbeldrehung sind ein paar Stiche: ruhig, leise und genau. Stell sie auf den Küchentisch und räume sie danach wieder weg.',
    'Amalia is for anyone who likes to set the pace. Every turn of the crank is a few stitches: calm, quiet and precise. Put it on the kitchen table and tuck it away again afterwards.',
  ],
  'model.wilhelmina.story': [
    'Je voeten trappen, je handen leiden de stof. Het grote vliegwiel houdt het ritme vast en in de laden liggen garen, spoeltjes en scharen klaar. Een machine die ook als meubelstuk de kamer siert.',
    'Die Füße treten, die Hände führen den Stoff. Das große Schwungrad hält den Rhythmus, in den Schubladen liegen Garn, Spulen und Scheren bereit. Eine Maschine, die auch als Möbelstück Freude macht.',
    'Your feet do the work and your hands guide the fabric. The large flywheel keeps the rhythm, and the drawers hold thread, bobbins and scissors. A machine that is also a fine piece of furniture.',
  ],
  'model.marlene.story': [
    'Ronde vormen, chroom en een zachte kleur: zo zag vooruitgang eruit in de jaren vijftig. De motor doet het zware werk, jij regelt de snelheid met het voetpedaal en het lampje verlicht je naad.',
    'Runde Formen, Chrom und eine sanfte Farbe: So sah Fortschritt in den Fünfzigern aus. Der Motor übernimmt die Arbeit, du regelst das Tempo mit dem Fußanlasser und die kleine Lampe beleuchtet deine Naht.',
    'Round lines, chrome and a soft colour: this is what progress looked like in the fifties. The motor does the hard work, you set the speed with the foot pedal and the little lamp lights your seam.',
  ],
  'fact.drive': ['Aandrijving', 'Antrieb', 'Drive'],
  'fact.power': ['Stroom', 'Strom', 'Electricity'],
  'fact.included': ['Inclusief', 'Inklusive', 'Comes with'],
  'fact.colour': ['Kleur', 'Farbe', 'Colour'],
  'fact.colourValue': ['Vrij te kiezen, versiering in goud, zilver of koper', 'Frei wählbar, Verzierung in Gold, Silber oder Kupfer', 'Your choice, decorated in gold, silver or copper'],
  'power.no': ['Niet nodig', 'Nicht nötig', 'Not needed'],
  'power.yes': ['Stopcontact nodig', 'Steckdose nötig', 'Needs a socket'],
  'model.amalia.drive': ['Handslinger', 'Handkurbel', 'Hand crank'],
  'model.wilhelmina.drive': ['Trapplank en drijfriem', 'Trittbrett und Treibriemen', 'Treadle and drive belt'],
  'model.marlene.drive': ['Elektromotor met voetpedaal', 'Elektromotor mit Fußanlasser', 'Electric motor with foot pedal'],
  'model.amalia.included': ['Houten voet', 'Holzsockel', 'Wooden base'],
  'model.wilhelmina.included': ['Tafel met laden en gietijzeren onderstel', 'Tisch mit Schubladen und Gusseisengestell', 'Table with drawers and cast-iron stand'],
  'model.marlene.included': ['Motor, voetpedaal en naailampje', 'Motor, Fußanlasser und Nählicht', 'Motor, foot pedal and sewing lamp'],
  'view.drag': ['Sleep om te draaien', 'Zum Drehen ziehen', 'Drag to rotate'],
  'sew.start': ['Laat naaien', 'Nähen lassen', 'Start sewing'],
  'sew.stop': ['Stop met naaien', 'Nähen anhalten', 'Stop sewing'],

  'ad.gift.title': ['Een cadeau met een verhaal', 'Ein Geschenk mit Geschichte', 'A gift with a story'],
  'ad.gift.text': [
    'Kies de lievelingskleur van wie je wilt verrassen en doe er een garenset bij.',
    'Wähle die Lieblingsfarbe der Person, die du überraschen möchtest, und lege ein Garnset dazu.',
    'Choose the favourite colour of the person you want to surprise, and add a thread set.',
  ],
  'ad.gift.button': ['Kies je cadeau', 'Geschenk wählen', 'Choose your gift'],
  'ad.start.title': ['Meteen aan de slag', 'Sofort loslegen', 'Ready to start sewing'],
  'ad.start.text': [
    'Naalden, olie, een schaar en een speldenkussen: leg ze gewoon bij je machine.',
    'Nadeln, Öl, Schere und Nadelkissen: Lege sie einfach zu deiner Maschine dazu.',
    'Needles, oil, scissors and a pin cushion: simply add them to your machine.',
  ],
  'ad.end.title': ['Welke past bij jou?', 'Welche passt zu dir?', 'Which one suits you?'],
  'ad.end.text': [
    'Slingeren, trappen of stroom: probeer alle kleuren in 3D.',
    'Kurbeln, treten oder Strom: Probiere alle Farben in 3D aus.',
    'Crank, treadle or electric: try every colour in 3D.',
  ],

  'ad.end.button': ['Naar de machines', 'Zu den Maschinen', 'To the machines'],

  'acc.title': ['Accessoires', 'Zubehör', 'Accessories'],
  'acc.lead': [
    'Alles voor aan de naaitafel. Je bestelt ze samen met je machine.',
    'Alles für den Nähtisch. Du bestellst sie zusammen mit deiner Maschine.',
    'Everything for the sewing table. You order them together with your machine.',
  ],
  'acc.add': ['Toevoegen', 'Hinzufügen', 'Add'],
  'acc.more': ['Eén meer', 'Eins mehr', 'Add one'],
  'acc.less': ['Eén minder', 'Eins weniger', 'Remove one'],
  'acc.added': ['{name} zit in je bestelling.', '{name} ist in deiner Bestellung.', '{name} is in your order.'],
  'acc.threads': ['Garenset, 12 kleuren', 'Garnset, 12 Farben', 'Thread set, 12 colours'],
  'acc.needles': ['Machinenaalden', 'Maschinennadeln', 'Machine needles'],
  'acc.oil': ['Naaimachineolie', 'Nähmaschinenöl', 'Sewing machine oil'],
  'acc.scissors': ['Stofschaar', 'Stoffschere', 'Fabric scissors'],
  'acc.cover': ['Stofhoes', 'Staubschutzhaube', 'Dust cover'],
  'acc.pincushion': ['Speldenkussen', 'Nadelkissen', 'Pin cushion'],
  'acc.threads.text': ['Twaalf klossen in een houten houder.', 'Zwölf Rollen in einem Holzhalter.', 'Twelve reels in a wooden holder.'],
  'acc.needles.text': ['Reservenaalden in een blikken doosje.', 'Ersatznadeln in einer Blechdose.', 'Spare needles in a tin.'],
  'acc.oil.text': ['Houdt het mechaniek soepel en stil.', 'Hält die Mechanik leichtgängig und leise.', 'Keeps the mechanism smooth and quiet.'],
  'acc.scissors.text': ['Scherpe schaar met messing ogen.', 'Scharfe Schere mit Messinggriffen.', 'Sharp shears with brass handles.'],
  'acc.cover.text': ['Gewatteerde hoes van bloemenstof.', 'Gesteppte Haube aus Blumenstoff.', 'Quilted hood in floral fabric.'],
  'acc.pincushion.text': ['De klassieke tomaat, met spelden.', 'Die klassische Tomate, mit Stecknadeln.', 'The classic tomato, pins included.'],

  'how.title': ['Zo werkt het', 'So funktioniert es', 'How it works'],
  'how.1': ['Kies een machine', 'Wähle eine Maschine', 'Pick a machine'],
  'how.1.text': ['Handslinger, trapmachine of elektrisch.', 'Handkurbel, Tretantrieb oder elektrisch.', 'Hand crank, treadle or electric.'],
  'how.2': ['Kies je kleuren', 'Wähle deine Farben', 'Choose your colours'],
  'how.2.text': ['Je ziet elke kleur direct op het 3D-model.', 'Du siehst jede Farbe sofort am 3D-Modell.', 'See every colour straight away on the 3D model.'],
  'how.3': ['Plaats je bestelling', 'Gib deine Bestellung auf', 'Place your order'],
  'how.3.text': ['Maak een account aan en vul je adres in. Betalen gaat op factuur.', 'Erstelle ein Konto und gib deine Adresse ein. Bezahlt wird auf Rechnung.', 'Create an account and enter your address. You pay by invoice.'],
  'how.4': ['Volg de status', 'Verfolge den Status', 'Follow the status'],
  'how.4.text': ['Onder Mijn bestellingen zie je hoe ver je bestelling is.', 'Unter Meine Bestellungen siehst du den Stand.', 'My orders shows how far your order is.'],

  'faq.title': ['Veelgestelde vragen', 'Häufige Fragen', 'Frequently asked questions'],
  'faq.1.q': ['Kan ik echt elke kleur kiezen?', 'Kann ich wirklich jede Farbe wählen?', 'Can I really choose any colour?'],
  'faq.1.a': [
    'Ja. Neem een van de vaste kleuren of meng je eigen kleur, met versiering in goud, zilver of koper.',
    'Ja. Nimm eine der Standardfarben oder mische deine eigene, mit Verzierung in Gold, Silber oder Kupfer.',
    'Yes. Take one of the standard colours or mix your own, decorated in gold, silver or copper.',
  ],
  'faq.2.q': ['Hoe betaal ik?', 'Wie bezahle ich?', 'How do I pay?'],
  'faq.2.a': ['Op factuur. Er wordt online niets afgeschreven.', 'Auf Rechnung. Online wird nichts abgebucht.', 'By invoice. Nothing is charged online.'],
  'faq.3.q': ['Kan ik accessoires los bestellen?', 'Kann ich Zubehör einzeln bestellen?', 'Can I order accessories on their own?'],
  'faq.3.a': ['Accessoires bestel je samen met een machine.', 'Zubehör bestellst du zusammen mit einer Maschine.', 'Accessories are ordered together with a machine.'],
  'faq.4.q': ['Waar zie ik mijn bestelling?', 'Wo sehe ich meine Bestellung?', 'Where can I see my order?'],
  'faq.4.a': ['Log in en open Mijn bestellingen. Daar staat de actuele status.', 'Melde dich an und öffne Meine Bestellungen. Dort steht der aktuelle Status.', 'Log in and open My orders. The current status is shown there.'],
  'faq.5.q': ['Heb ik stroom nodig?', 'Brauche ich Strom?', 'Do I need electricity?'],
  'faq.5.a': ['Alleen voor de Marlene. Amalia en Wilhelmina werken met de hand of de voeten.', 'Nur für die Marlene. Amalia und Wilhelmina laufen mit Hand oder Fuß.', 'Only for Marlene. Amalia and Wilhelmina are powered by hand or foot.'],

  'order.machine': ['Machine', 'Maschine', 'Machine'],
  'order.addExtras': ['Accessoires toevoegen', 'Zubehör hinzufügen', 'Add accessories'],
  'order.savedExtras': [
    'Je accessoires zijn bewaard. Kies eerst een machine om ze samen te bestellen.',
    'Dein Zubehör ist gespeichert. Wähle zuerst eine Maschine, um es mitzubestellen.',
    'Your accessories are saved. Choose a machine first to order them together.',
  ],
};

function initialLanguage() {
  const stored = localStorage.getItem('lang');
  if (LANGUAGES.includes(stored)) return stored;
  const preferred = navigator.language?.slice(0, 2);
  return LANGUAGES.includes(preferred) ? preferred : 'nl';
}

let language = initialLanguage();

export const getLanguage = () => language;

export function setLanguage(next) {
  language = next;
  localStorage.setItem('lang', next);
  document.documentElement.lang = next;
}

export function t(key, values = {}) {
  const entry = STRINGS[key];
  if (!entry) return key;
  return entry[LANGUAGES.indexOf(language)].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

export const money = (cents) => new Intl.NumberFormat(LOCALES[language], { style: 'currency', currency: 'EUR' }).format(cents / 100);
export const date = (iso) => new Intl.DateTimeFormat(LOCALES[language], { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
export const countryName = (code) => new Intl.DisplayNames([LOCALES[language]], { type: 'region' }).of(code);
export const languageName = (code) => new Intl.DisplayNames([LOCALES[language]], { type: 'language' }).of(code);
