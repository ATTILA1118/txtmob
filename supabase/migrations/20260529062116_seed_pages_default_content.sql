/*
  # Seed default page content

  ## Summary
  Inserts the 6 default content pages used on the site. Content is placeholder
  text in Romanian — admin can edit these from the admin panel.

  ## Pages inserted
  - despre-noi     — Despre noi
  - livrare        — Livrare și montaj
  - garantie       — Garanție
  - returnare      — Returnare produse
  - gdpr           — Protecția datelor (GDPR)
  - contact        — Contact
*/

INSERT INTO pages (slug, title, content) VALUES
(
  'despre-noi',
  'Despre noi',
  'MobilaRO este un producător român de mobilă modulară de înaltă calitate. Activăm în domeniu de peste 10 ani și ne mândrim cu fiecare produs fabricat în atelierele noastre.

## Cine suntem

Suntem o echipă de profesioniști pasionați de design și calitate. Fiecare corp de mobilă trece printr-un proces riguros de producție, de la selecția materialelor până la livrarea la client.

## Misiunea noastră

Să oferim mobilă modulară configurabilă, accesibilă și durabilă, adaptată nevoilor fiecărui client. Credem că o casă frumoasă începe cu mobilă bine gândită.

## De ce să ne alegi

- Materiale certificate (PAL E1, lemn masiv FSC)
- Producție 100% românească
- Garanție 3 ani la toate produsele
- Serviciu de livrare și montaj profesionist
- Consultanță gratuită înainte de comandă'
),
(
  'livrare',
  'Livrare și montaj',
  '## Livrare

Oferim livrare gratuită în localitate și împrejurimi pentru comenzi de peste 1.000 RON. Pentru alte zone, costul de transport se calculează în funcție de distanță.

**Termen de livrare:** 3–5 zile lucrătoare pentru produse din stoc, 10–15 zile lucrătoare pentru produse la comandă.

## Montaj

Echipa noastră de montaj profesionist este disponibilă pentru instalarea mobilei la domiciliu. Serviciul de montaj se facturează separat, în funcție de complexitatea comenzii.

**Program:** Luni–Vineri: 9:00–18:00, Sâmbătă: 10:00–15:00

## Condiții de livrare

- Livrarea se face la adresa specificată în comandă
- La recepție, verificați integritatea coletelor înainte de a semna
- Orice deteriorare constatată la livrare trebuie menționată pe aviz
- Contactați-ne în maxim 24 ore dacă descoperiți defecte ascunse'
),
(
  'garantie',
  'Garanție',
  '## Garanție 3 ani

Toate produsele MobilaRO beneficiază de garanție 3 ani de la data achiziției.

## Ce acoperă garanția

- Defecte de fabricație
- Defecte ale materialelor
- Probleme structurale apărute în condiții normale de utilizare

## Ce nu acoperă garanția

- Deteriorări cauzate de utilizare necorespunzătoare
- Uzura normală a produsului
- Deteriorări cauzate de lichide, umiditate excesivă sau temperaturi extreme
- Modificări aduse produsului de către client

## Cum valorificați garanția

Contactați-ne la contact@mobilaro.ro sau la telefon +40 21 123 4567, menționând numărul comenzii și descrierea problemei. Vom răspunde în maxim 2 zile lucrătoare.'
),
(
  'returnare',
  'Returnare produse',
  '## Dreptul de returnare

Conform legislației în vigoare, aveți dreptul să returnați produsele în termen de 14 zile calendaristice de la primire, fără a fi nevoie să justificați decizia.

## Condiții de returnare

- Produsul trebuie să fie în starea originală, nefolosit și neasamblat
- Ambalajul original trebuie să fie intact
- Produsele la comandă (cu dimensiuni sau configurații personalizate) nu pot fi returnate

## Procedura de returnare

1. Trimiteți un email la contact@mobilaro.ro cu subiectul "Returnare – [Număr comandă]"
2. Veți primi confirmarea și instrucțiunile de returnare în 24–48 ore
3. Expediați produsul la adresa indicată
4. Rambursarea se face în maxim 14 zile de la primirea produsului returnat

## Costul returnării

Costul transportului pentru returnare este suportat de client, cu excepția cazurilor în care produsul are defecte de fabricație.'
),
(
  'gdpr',
  'Protecția datelor (GDPR)',
  '## Politica de confidențialitate

MobilaRO respectă confidențialitatea datelor dumneavoastră personale și se angajează să le protejeze în conformitate cu Regulamentul (UE) 2016/679 (GDPR).

## Ce date colectăm

- Nume și prenume
- Adresă de email
- Număr de telefon
- Adresă de livrare
- Istoricul comenzilor

## Cum folosim datele

- Procesarea și livrarea comenzilor
- Comunicări legate de comenzile dumneavoastră
- Îmbunătățirea serviciilor noastre

## Drepturile dumneavoastră

- **Acces:** Puteți solicita o copie a datelor stocate
- **Rectificare:** Puteți corecta datele inexacte
- **Ștergere:** Puteți solicita ștergerea datelor ("dreptul de a fi uitat")
- **Opoziție:** Vă puteți opune prelucrării datelor

## Contact

Pentru orice solicitare legată de datele personale, contactați-ne la: gdpr@mobilaro.ro'
),
(
  'contact',
  'Contact',
  '## Suntem aici pentru tine

Nu ezitați să ne contactați pentru orice întrebare, sugestie sau pentru a solicita o ofertă personalizată.

## Date de contact

**Adresă:** Str. Mobilei 15, București, România

**Telefon:** +40 21 123 4567

**Email:** contact@mobilaro.ro

## Program

Luni – Vineri: 9:00 – 18:00
Sâmbătă: 10:00 – 15:00
Duminică: Închis

## Showroom

Vă invităm să vizitați showroom-ul nostru pentru a vedea produsele în mod direct și pentru consultanță gratuită cu unul dintre specialiștii noștri.'
)
ON CONFLICT (slug) DO NOTHING;
