# services/script_scan.py

import re
from datetime import date
from typing import Optional, Dict, Any

# AI - prefixul numeric

AI_FIXE = {
"01": 14, # GTIN (14 cifre)
"17": 6, # Data expirării (YYMMDD)
}

AI_VARIABILE = {"10", "21", "240", "241", "242", "243", "250", "251"}
SEPARATOR_FNC1 = chr(29)

def \_elimina_id_simbol(text: str) -> str:
return re.sub(r"^\]..", "", text)

def \_inlocuieste_fnc1(text: str) -> str:
return text.replace(SEPARATOR_FNC1, "")

def parseaza_scan(brut: str) -> Dict[str, Any]:
"""
Parsează un șir GS1 DataMatrix în câmpuri: - pc (GTIN, AI 01) - sn (seria, AI 21) - lot (AI 10) - data_exp (AI 17, convertit la datetime.date)
"""
print(f"Intrare brută: {brut!r}")

    text = _elimina_id_simbol(brut or "")
    text = _inlocuieste_fnc1(text)

    poz = 0
    n = len(text)
    campuri: Dict[str, str] = {}

    while poz < n:
        ai = text[poz:poz + 2]
        lungime_ai = 2
        if not ai.isdigit() or (ai not in AI_FIXE and ai not in AI_VARIABILE):
            ai = text[poz:poz + 3]
            lungime_ai = 3
            if not ai.isdigit() or (ai not in AI_FIXE and ai not in AI_VARIABILE):
                ai = text[poz:poz + 4]
                lungime_ai = 4
                if not ai.isdigit() or (ai not in AI_FIXE and ai not in AI_VARIABILE):
                    raise ValueError(
                        f"Nu pot detecta AI la poziția {poz} în: {text[poz:poz+6]!r}"
                    )
        poz += lungime_ai

        if ai in AI_FIXE:
            lungime_valoare = AI_FIXE[ai]
            if poz + lungime_valoare > n:
                raise ValueError(f"AI ({ai}) trunchiat.")
            valoare = text[poz:poz + lungime_valoare]
            poz += lungime_valoare
        else:
            inceput = poz
            while poz < n:
                candidati2 = text[poz:poz + 2] if poz + 2 <= n else ""
                candidati3 = text[poz:poz + 3] if poz + 3 <= n else ""
                candidati4 = text[poz:poz + 4] if poz + 4 <= n else ""
                if (
                    candidati2 in AI_FIXE
                    or candidati2 in AI_VARIABILE
                    or candidati3 in AI_FIXE
                    or candidati3 in AI_VARIABILE
                    or candidati4 in AI_FIXE
                    or candidati4 in AI_VARIABILE
                ):
                    break
                poz += 1
            valoare = text[inceput:poz]

        campuri[ai] = valoare
        print(f"AI: {ai}, Valoare: {valoare}")

    rezultat: Dict[str, Any] = {}
    if "01" in campuri:
        rezultat["pc"] = campuri["01"]  # GTIN
    if "21" in campuri:
        rezultat["sn"] = campuri["21"]
    if "10" in campuri:
        rezultat["lot"] = campuri["10"]
    if "17" in campuri:
        if not campuri["17"].isdigit() or len(campuri["17"]) != 6:
            raise ValueError(f"Format invalid pentru data de expirare (17): {campuri['17']}")
        aa = int(campuri["17"][0:2])
        ll = int(campuri["17"][2:4])
        zz = int(campuri["17"][4:6])
        an = 2000 + aa
        rezultat["data_exp"] = date(an, ll, zz)
        print(f"Data expirării parsată: {rezultat['data_exp']}")

    return rezultat

def citeste_cod_scan(
mesaj_prompt: str = "Scanați codul GS1 DataMatrix de pe medicament: ",
completare_manuala: bool = True,
) -> Optional[Dict[str, Any]]:
"""
Citește de la scanner (sau de la tastatură) un șir brut și îl parsează cu parseaza_scan.
Returnează: - dict cu cheile: pc (GTIN), sn, lot, data_exp (dacă există) - None dacă nu se citește nimic sau apare o eroare de parsare.

    Dacă completare_manuala=True:
      - dacă lot sau data_exp lipsesc din cod, le cere de la utilizator.
    """
    brut = input(mesaj_prompt).strip()
    if not brut:
        print("❌ Nu s-a citit niciun cod.")
        return None

    try:
        info = parseaza_scan(brut)
    except ValueError as e:
        print(f"❌ Eroare la parsarea codului GS1: {e}")
        return None

    # Completare manuală pentru LOT și DATA_EXP dacă lipsesc
    if completare_manuala:
        if "lot" not in info or not info["lot"]:
            lot = input("LOT (10) nu a fost găsit în cod. Introduceți LOT: ").strip()
            if lot:
                info["lot"] = lot
            else:
                print("⚠ LOT-ul rămâne necunoscut.")

        if "data_exp" not in info or not info["data_exp"]:
            data_str = input(
                "Data expirării nu a fost găsită. Introduceți (YYYY-MM-DD) sau Enter pentru a sări: "
            ).strip()
            if data_str:
                try:
                    an, luna, zi = map(int, data_str.split("-"))
                    info["data_exp"] = date(an, luna, zi)
                except Exception:
                    print("❌ Format invalid pentru data expirării. Se ignoră.")

    # Print informativ
    if "pc" in info:
        print(f"GTIN (01): {info['pc']}")
    else:
        print("⚠ Codul nu conține AI (01) pentru GTIN.")

    if "lot" in info:
        print(f"LOT (10): {info['lot']}")
    if "sn" in info:
        print(f"SN (21): {info['sn']}")
    if "data_exp" in info:
        print(f"EXP (17): {info['data_exp']}")

    return info

# services/stoc_loturi_service.py

from datetime import date
from typing import Optional

from sqlalchemy.orm import Session

from db.connect_db import db
from classes import Medicament, StocLoturi

# =====================================

# HELPERI INTERNI

# =====================================

def \_parse_data_exp_from_input(prompt: str = "Data expirării (YYYY-MM-DD): ") -> Optional[date]:
valoare = input(prompt).strip()
if not valoare:
print("❌ Data expirării este obligatorie.")
return None
try:
an, luna, zi = map(int, valoare.split("-"))
return date(an, luna, zi)
except Exception:
print("❌ Format invalid. Folosește YYYY-MM-DD (ex: 2028-02-29).")
return None

def \_get_lot_row(
session: Session,
medicament_id: int,
lot: str,
data_exp: date,
sn: Optional[str] = None,
) -> Optional[StocLoturi]:
"""
Caută un rând în stoc_loturi pentru combinația (medicament_id, lot, data_exp, sn).
"""
return (
session.query(StocLoturi)
.filter(
StocLoturi.medicament_id == medicament_id,
StocLoturi.lot == lot,
StocLoturi.data_exp == data_exp,
StocLoturi.sn == sn,
)
.one_or_none()
)

def \_alege_lot_pentru_medicament(med: Medicament) -> Optional[StocLoturi]:
"""
Afișează toate loturile existente pentru un medicament și lasă utilizatorul să aleagă unul.
Util pentru corecții / eliberare manuală.
"""
session: Session = db.session
loturi = (
session.query(StocLoturi)
.filter(StocLoturi.medicament_id == med.nr)
.order_by(StocLoturi.data_exp.asc(), StocLoturi.lot.asc(), StocLoturi.sn.asc())
.all()
)

    if not loturi:
        print("❌ Nu există stoc pe loturi pentru acest medicament.")
        return None

    print(f"\nLoturi pentru '{med.denumire}':")
    for idx, sl in enumerate(loturi, start=1):
        print(
            f"{idx}. LOT={sl.lot} | EXP={sl.data_exp} | "
            f"PC={sl.pc or '-'} | SN={sl.sn or '-'} | "
            f"LOC={sl.locatie or '-'} | STOC={sl.cantitate_curenta}"
        )

    opt = input("Alege numărul lotului: ").strip()
    try:
        idx = int(opt)
    except ValueError:
        print("❌ Opțiune invalidă.")
        return None

    if not (1 <= idx <= len(loturi)):
        print("❌ Opțiune invalidă.")
        return None

    return loturi[idx - 1]

def \_get_fefo_lot_unexpired(session: Session, medicament_id: int) -> Optional[StocLoturi]:
"""
Returnează lotul FEFO (data_exp cea mai mică) pentru un medicament: - doar loturi cu cantitate_curenta > 0 - doar loturi cu data_exp >= azi (neexpirate)
"""
azi = date.today()
return (
session.query(StocLoturi)
.filter(
StocLoturi.medicament_id == medicament_id,
StocLoturi.cantitate_curenta > 0,
StocLoturi.data_exp >= azi,
)
.order_by(StocLoturi.data_exp.asc(), StocLoturi.id.asc())
.first()
)

# =====================================

# OPERAȚII DE BAZĂ (API pe lot)

# =====================================

def adauga_in_stoc_pe_lot(
medicament_id: int,
lot: str,
data_exp: date,
cantitate: int,
sn: Optional[str] = None,
locatie: Optional[str] = None,
pc: Optional[str] = None,
) -> bool:
"""
Crește stocul pentru combinația (medicament_id, lot, data_exp, sn).
Creează rând nou dacă nu există.
Validatorul din StocLoturi va verifica data_exp și va notifica Arduino.
"""
if cantitate <= 0:
print("❌ Cantitatea trebuie să fie > 0.")
return False

    session: Session = db.session
    try:
        row = _get_lot_row(session, medicament_id, lot, data_exp, sn)
        if row:
            row.cantitate_curenta += cantitate
            # dacă nu avea PC și acum îl primim (din scan), îl completăm
            if pc and not row.pc:
                row.pc = pc
        else:
            row = StocLoturi(
                medicament_id=medicament_id,
                lot=lot,
                data_exp=data_exp,   # aici se declanșează validate_data_exp + Arduino
                sn=sn,
                locatie=locatie,
                cantitate_curenta=cantitate,
                pc=pc,
            )
            session.add(row)

        session.commit()
        return True
    except Exception as e:
        session.rollback()
        print(f"❌ Eroare la adăugarea în stoc pe lot: {e}")
        return False

def scade_stoc_pe_lot(
medicament_id: int,
lot: str,
data_exp: date,
cantitate: int,
sn: Optional[str] = None,
) -> bool:
"""
Scade stocul pentru combinația (medicament_id, lot, data_exp, sn).
NU permite stoc negativ.
"""
if cantitate <= 0:
print("❌ Cantitatea trebuie să fie > 0.")
return False

    session: Session = db.session
    try:
        row = _get_lot_row(session, medicament_id, lot, data_exp, sn)
        if row is None:
            print("❌ Nu există acest lot în stoc.")
            return False

        if row.cantitate_curenta < cantitate:
            print(
                f"⚠ Stoc insuficient pe lot: ai {row.cantitate_curenta}, "
                f"vrei să scazi {cantitate}."
            )
            return False

        row.cantitate_curenta -= cantitate
        session.commit()
        return True
    except Exception as e:
        session.rollback()
        print(f"❌ Eroare la scăderea stocului pe lot: {e}")
        return False

def seteaza_stoc_pe_lot(
medicament_id: int,
lot: str,
data_exp: date,
cantitate_noua: int,
sn: Optional[str] = None,
locatie: Optional[str] = None,
pc: Optional[str] = None,
) -> bool:
"""
Setează exact cantitatea curentă pentru un lot (corecție).
Creează rând dacă nu există.
"""
if cantitate_noua < 0:
print("❌ Cantitatea nu poate fi negativă.")
return False

    session: Session = db.session
    try:
        row = _get_lot_row(session, medicament_id, lot, data_exp, sn)
        if row is None:
            row = StocLoturi(
                medicament_id=medicament_id,
                lot=lot,
                data_exp=data_exp,
                sn=sn,
                locatie=locatie,
                cantitate_curenta=cantitate_noua,
                pc=pc,
            )
            session.add(row)
        else:
            row.cantitate_curenta = cantitate_noua
            if pc and not row.pc:
                row.pc = pc

        session.commit()
        return True
    except Exception as e:
        session.rollback()
        print(f"❌ Eroare la setarea stocului pe lot: {e}")
        return False

# =====================================

# FUNCȚII INTERACTIVE PENTRU MENIU

# =====================================

def adauga_stoc_lot_manual() -> None:
"""
Flux: - alegi medicamentul după nume - dacă există deja loturi pentru el, poți:
_ alege un LOT existent
_ sau introduce un LOT nou - introduci număr de cutii + bucăți/cutie - se calculează cantitatea totală și se adaugă pe lotul ales
"""
from services.medicamente_service import cauta_medicament_dupa_nume

    print("\n=== ADAUGĂ STOC PE LOT (MANUAL) ===")
    med = cauta_medicament_dupa_nume(return_obj=True)
    if not med:
        return

    session: Session = db.session

    loturi_existente: list[StocLoturi] = (
        session.query(StocLoturi)
        .filter(StocLoturi.medicament_id == med.nr)
        .order_by(StocLoturi.data_exp.asc(), StocLoturi.lot.asc(), StocLoturi.sn.asc())
        .all()
    )

    lot: str
    data_exp_val: date
    sn: Optional[str]
    locatie: Optional[str]
    pc: Optional[str]

    if loturi_existente:
        print(f"\nExistă deja următoarele loturi pentru '{med.denumire}':")
        for idx, sl in enumerate(loturi_existente, start=1):
            print(
                f"{idx}. LOT={sl.lot} | EXP={sl.data_exp} | "
                f"PC={sl.pc or '-'} | SN={sl.sn or '-'} | "
                f"LOC={sl.locatie or '-'} | STOC={sl.cantitate_curenta}"
            )
        print(f"{len(loturi_existente) + 1}. Introdu LOT NOU")

        opt = input("Alege o opțiune (număr): ").strip()
        try:
            idx = int(opt)
        except ValueError:
            print("❌ Opțiune invalidă.")
            return

        if 1 <= idx <= len(loturi_existente):
            ales = loturi_existente[idx - 1]
            lot = ales.lot
            data_exp_val = ales.data_exp
            sn = ales.sn
            locatie = ales.locatie
            pc = ales.pc
            print(
                f"✔ Vei adăuga stoc pe LOT EXISTENT: "
                f"LOT={lot}, EXP={data_exp_val}, PC={pc or '-'}, SN={sn or '-'}, "
                f"LOC={locatie or '-'}"
            )
        elif idx == len(loturi_existente) + 1:
            lot = input("LOT (nou): ").strip()
            if not lot:
                print("❌ LOT-ul este obligatoriu.")
                return

            data_exp_val = _parse_data_exp_from_input()
            if data_exp_val is None:
                return

            pc = input("PC / GTIN (opțional, Enter dacă nu există): ").strip() or None
            sn = input("SN (opțional, Enter dacă nu există): ").strip() or None
            locatie = input("Locație (opțional): ").strip() or None
        else:
            print("❌ Opțiune invalidă.")
            return
    else:
        print(f"\nNu există încă loturi pentru '{med.denumire}'. Introdu un LOT nou.")
        lot = input("LOT: ").strip()
        if not lot:
            print("❌ LOT-ul este obligatoriu.")
            return

        data_exp_val = _parse_data_exp_from_input()
        if data_exp_val is None:
            return

        pc = input("PC / GTIN (opțional, Enter dacă nu există): ").strip() or None
        sn = input("SN (opțional, Enter dacă nu există): ").strip() or None
        locatie = input("Locație (opțional): ").strip() or None

    try:
        cutii = int(input("Număr cutii de adăugat: ").strip())
        buc_per_cutie = int(input("Bucăți per cutie: ").strip())
    except ValueError:
        print("❌ Valorile pentru cutii și bucăți/cutie trebuie să fie numere întregi.")
        return

    if cutii <= 0 or buc_per_cutie <= 0:
        print("❌ Cutiile și bucățile per cutie trebuie să fie > 0.")
        return

    cant = cutii * buc_per_cutie

    ok = adauga_in_stoc_pe_lot(
        medicament_id=med.nr,
        lot=lot,
        data_exp=data_exp_val,
        cantitate=cant,
        sn=sn,
        locatie=locatie,
        pc=pc,
    )

    if ok:
        print(
            f"✅ Adăugat {cant} bucăți ( {cutii} cutii x {buc_per_cutie} buc/cutie ) "
            f"pentru '{med.denumire}', LOT={lot}, EXP={data_exp_val}, "
            f"PC={pc or '-'}, SN={sn or '-'}."
        )
    else:
        print("❌ Nu s-a putut adăuga stocul pe lot.")

def adauga_stoc_lot_prin_scan() -> None:
"""
Flux: - scanezi GS1 (01, 10, 17, 21) - legi scan-ul de un medicament (momentan după nume) - adaugi stoc pe lotul scanat.
"""
from services.script_scan import citeste_cod_scan
from services.medicamente_service import cauta_medicament_dupa_nume

    print("\n=== ADAUGĂ STOC PE LOT PRIN SCAN (GS1) ===")
    info = citeste_cod_scan("Scanați codul GS1 pentru INTRARE STOC: ")
    if info is None:
        return

    med = cauta_medicament_dupa_nume(return_obj=True)
    if not med:
        return

    lot = info.get("lot")
    data_exp_val = info.get("data_exp")
    sn = info.get("sn")
    pc = info.get("pc")  # PC / GTIN din scan, dacă există

    if not lot:
        lot = input("LOT nu a fost găsit în GS1. Introduceți LOT: ").strip()
        if not lot:
            print("❌ LOT-ul este obligatoriu.")
            return

    if not data_exp_val:
        data_exp_val = _parse_data_exp_from_input()
        if data_exp_val is None:
            return

    print(
        f"Folosim LOT={lot}, EXP={data_exp_val}, PC={pc or '-'}, "
        f"SN={sn or '-'} pentru '{med.denumire}'."
    )

    locatie = input("Locație (opțional): ").strip() or None

    try:
        cant = int(input("Cantitate (bucăți) de adăugat: ").strip())
    except ValueError:
        print("❌ Cantitatea trebuie să fie un număr întreg.")
        return

    ok = adauga_in_stoc_pe_lot(
        medicament_id=med.nr,
        lot=lot,
        data_exp=data_exp_val,
        cantitate=cant,
        sn=sn,
        locatie=locatie,
        pc=pc,
    )

    if ok:
        print(
            f"✅ Adăugat {cant} bucăți pentru '{med.denumire}' "
            f"pe LOT={lot}, EXP={data_exp_val}, PC={pc or '-'}, SN={sn or '-'}."
        )
    else:
        print("❌ Nu s-a putut adăuga stocul pe lot.")

def elibereaza_stoc_lot_prin_scan() -> None:
"""
Flux: - scanezi GS1 - legi de medicament (după nume) - verifică FEFO (avertisment dacă nu eliberezi din lotul cel mai vechi neexpirat) - scazi stoc exact de pe lotul scanat.
"""
from services.script_scan import citeste_cod_scan
from services.medicamente_service import cauta_medicament_dupa_nume

    print("\n=== ELIBEREAZĂ STOC PE LOT PRIN SCAN (GS1) ===")
    info = citeste_cod_scan("Scanați codul GS1 pentru ELIBERARE STOC: ")
    if info is None:
        return

    med = cauta_medicament_dupa_nume(return_obj=True)
    if not med:
        return

    lot = info.get("lot")
    data_exp_val = info.get("data_exp")
    sn = info.get("sn")
    pc = info.get("pc")

    if not lot or not data_exp_val:
        print("⚠ Codul nu conține LOT sau DATA_EXP complete.")
        lot = lot or input("LOT: ").strip()
        if not lot:
            print("❌ LOT-ul este obligatoriu.")
            return

        if not data_exp_val:
            data_exp_val = _parse_data_exp_from_input()
            if data_exp_val is None:
                return

    session: Session = db.session

    # === FEFO CHECK ===
    fefo_lot = _get_fefo_lot_unexpired(session, med.nr)

    if fefo_lot:
        same_lot = (
            fefo_lot.lot == lot
            and fefo_lot.data_exp == data_exp_val
            and (fefo_lot.sn or "") == (sn or "")
        )
        if not same_lot:
            print("\n⚠ AVERTISMENT FEFO:")
            print(
                f"  Cel mai vechi lot NEEXPIRAT pentru '{med.denumire}' este:\n"
                f"    LOT={fefo_lot.lot}, EXP={fefo_lot.data_exp}, "
                f"PC={fefo_lot.pc or '-'}, SN={fefo_lot.sn or '-'}, "
                f"STOC={fefo_lot.cantitate_curenta} bucăți."
            )
            print(
                f"  Tu încerci să eliberezi de pe LOT={lot}, EXP={data_exp_val}, "
                f"PC={pc or '-'}, SN={sn or '-'}."
            )
            rasp = input(
                "Dorești TOTUȘI să continui eliberarea de pe lotul scanat? (da/nu): "
            ).strip().lower()
            if rasp not in ("da", "d", "yes", "y"):
                print("ℹ Eliberare anulată pentru a respecta FEFO.")
                return

    try:
        cant = int(input("Cantitate (bucăți) de ELIBERAT: ").strip())
    except ValueError:
        print("❌ Cantitatea trebuie să fie un număr întreg.")
        return

    ok = scade_stoc_pe_lot(
        medicament_id=med.nr,
        lot=lot,
        data_exp=data_exp_val,
        cantitate=cant,
        sn=sn,
    )

    if ok:
        print(
            f"✅ Eliberate {cant} bucăți din '{med.denumire}' "
            f"LOT={lot}, EXP={data_exp_val}, PC={pc or '-'}, SN={sn or '-'}."
        )
    else:
        print("❌ Nu s-a putut elibera stocul pe lot.")

def corecteaza_stoc_lot() -> None:
"""
Corecție de stoc la nivel de LOT: - alegi medicamentul - alegi unul dintre loturile existente - setezi noua valoare de stoc
"""
from services.medicamente_service import cauta_medicament_dupa_nume

    print("\n=== CORECȚIE STOC PE LOT ===")
    med = cauta_medicament_dupa_nume(return_obj=True)
    if not med:
        return

    lot_row = _alege_lot_pentru_medicament(med)
    if not lot_row:
        return

    try:
        nou = int(
            input(
                f"Stoc curent pe LOT={lot_row.lot}, EXP={lot_row.data_exp}, "
                f"PC={lot_row.pc or '-'}, SN={lot_row.sn or '-'} "
                f"este {lot_row.cantitate_curenta}. Introdu noul stoc (bucăți): "
            ).strip()
        )
    except ValueError:
        print("❌ Trebuie să fie un număr întreg.")
        return

    ok = seteaza_stoc_pe_lot(
        medicament_id=med.nr,
        lot=lot_row.lot,
        data_exp=lot_row.data_exp,
        cantitate_noua=nou,
        sn=lot_row.sn,
        locatie=lot_row.locatie,
        pc=lot_row.pc,
    )

    if ok:
        print(
            f"✅ Stocul pentru '{med.denumire}' LOT={lot_row.lot}, "
            f"EXP={lot_row.data_exp}, PC={lot_row.pc or '-'}, "
            f"SN={lot_row.sn or '-'} a fost setat la {nou} bucăți."
        )
    else:
        print("❌ Nu s-a putut corecta stocul pe lot.")
