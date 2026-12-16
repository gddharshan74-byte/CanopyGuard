from typing import Dict, Optional

# Verified Bengaluru urban flora reference classification (binomial lowercase -> status).
# Unmatched species are reported explicitly as "Unverified taxonomy" rather than guessed.
VERIFIED_SPECIES_ORIGIN: Dict[str, str] = {
    "pongamia pinnata": "Native",
    "azadirachta indica": "Native",
    "ficus benghalensis": "Native",
    "ficus religiosa": "Native",
    "ficus racemosa": "Native",
    "mangifera indica": "Native",
    "artocarpus heterophyllus": "Native",
    "tamarindus indica": "Native",
    "syzygium cumini": "Native",
    "terminalia arjuna": "Native",
    "butea monosperma": "Native",
    "michelia champaca": "Native",
    "magnolia champaca": "Native",
    "millingtonia hortensis": "Native",
    "cassia fistula": "Native",
    "lagerstroemia speciosa": "Native",
    "albizia lebbeck": "Native",
    "dalbergia sissoo": "Native",
    "bauhinia purpurea": "Native",
    "madhuca longifolia": "Native",
    "alstonia scholaris": "Native",
    "polyalthia longifolia": "Native",
    "samanea saman": "Non-native",
    "tabebuia rosea": "Non-native",
    "tabebuia argentea": "Non-native",
    "handroanthus impetiginosus": "Non-native",
    "delonix regia": "Non-native",
    "peltophorum pterocarpum": "Non-native",
    "jacaranda mimosifolia": "Non-native",
    "spathodea campanulata": "Non-native",
    "swietenia macrophylla": "Non-native",
    "swietenia mahagoni": "Non-native",
    "leucaena leucocephala": "Non-native",
    "acacia auriculiformis": "Non-native",
    "grevillea robusta": "Non-native",
}

VERIFIED_COMMON_ORIGIN: Dict[str, str] = {
    "honge": "Native",
    "neem": "Native",
    "banyan": "Native",
    "peepal": "Native",
    "mango": "Native",
    "jackfruit": "Native",
    "tamarind": "Native",
    "jamun": "Native",
    "nerale": "Native",
    "sampige": "Native",
    "rain tree": "Non-native",
    "pink trumpet": "Non-native",
    "gulmohar": "Non-native",
    "copper pod": "Non-native",
    "jacaranda": "Non-native",
    "african tulip": "Non-native",
    "silver oak": "Non-native",
}


def classify_species_origin(
    species_scientific: Optional[str], species_common: Optional[str]
) -> str:
    if species_scientific:
        key = species_scientific.strip().lower()
        if key in VERIFIED_SPECIES_ORIGIN:
            return VERIFIED_SPECIES_ORIGIN[key]
    if species_common:
        key = species_common.strip().lower()
        if key in VERIFIED_COMMON_ORIGIN:
            return VERIFIED_COMMON_ORIGIN[key]
    return "Unverified taxonomy"
