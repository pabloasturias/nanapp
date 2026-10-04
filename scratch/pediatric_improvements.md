# Pediatric App Improvements & Features

Based on a review of the current features in the `components/tools` and `components/guides` directories, and guided by medical best practices (such as the AAP guidelines) and child development, here are 5 concrete proposals to improve the baby tracking/care app:

## 1. Interactive Fever & Symptom Tracker with Triage Alerts
**Current state:** There is a `MedsWidget` and an `EndocrineWidget`, but no specific tool for managing acute illness.
**Proposal:** Create a dedicated Symptom & Fever Tracker. This tool would allow parents to log temperature readings over time and note associated symptoms (cough, vomiting, rash, etc.). Crucially, it should include AAP-based triage alerts. For example, if a temperature of >100.4°F (38°C) is logged for an infant under 3 months of age, the app should immediately prompt the user to seek emergency medical care or call their pediatrician.

## 2. Edinburgh Postnatal Depression Scale (EPDS) Integration
**Current state:** The app features a `MamaWidget` and a `MentalGuide`, which is a great start for maternal focus.
**Proposal:** Integrate a periodic, interactive EPDS (Edinburgh Postnatal Depression Scale) questionnaire into the maternal tracking section. The AAP strongly recommends pediatricians screen mothers for postpartum depression at the 1-, 2-, 4-, and 6-month well-child visits. Having this built into the app allows mothers to self-monitor and alerts them to seek professional help if their score indicates potential postpartum depression or anxiety (PMADs).

## 3. Dedicated Tummy Time Tracker
**Current state:** The app tracks developmental milestones and even head position (`HeadPositionWidget`), which is excellent for monitoring plagiocephaly.
**Proposal:** Add a specific "Tummy Time Tracker" to record minutes spent on the tummy each day. The AAP recommends starting tummy time soon after hospital discharge, building up to 15-30 minutes total daily by 7 weeks. Tracking this encourages parents to meet the goals, aiding in gross motor development (neck/core strength) and actively preventing positional plagiocephaly.

## 4. Routine Supplement Tracking (Vitamin D & Iron)
**Current state:** Medications can be tracked in `MedsWidget`, and feeding in `BreastfeedingWidget`/`BottleWidget`/`SolidsWidget`.
**Proposal:** Create a specific tracking toggle or reminder for daily infant supplements, specifically Vitamin D and Iron. The AAP recommends that all exclusively or partially breastfed infants receive 400 IU of supplemental vitamin D daily beginning in the first few days of life to prevent rickets. Keeping this separate from "sick medications" ensures it becomes part of the daily preventive routine.

## 5. "ABC's of Safe Sleep" Interactive Checklist
**Current state:** There is a `SleepGuide` and `SleepWidget` to track sleep duration.
**Proposal:** Implement an interactive Safe Sleep checklist (Alone, Back, Crib) for the newborn phase (0-6 months). Parents would periodically review a quick checklist confirming the baby is sleeping on their back, on a firm surface, without loose bedding, and in the parents' room but not the same bed. This reinforces AAP safe sleep guidelines, actively educating parents to reduce the risk of SIDS (Sudden Infant Death Syndrome).
