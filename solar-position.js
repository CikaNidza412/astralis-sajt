const solarExamples = {
    before: ['2026-03-20', '13:00', '+01:00'],
    after: ['2026-03-20', '19:00', '+01:00'],
    june: ['2026-06-21', '14:00', '+02:00']
};

const solarLabels = {
    sr: {
        locale: 'sr-Latn-RS',
        signs: ['Ovan', 'Bik', 'Blizanci', 'Rak', 'Lav', 'Devica', 'Vaga', 'Škorpija', 'Strelac', 'Jarac', 'Vodolija', 'Ribe'],
        invalid: 'Unesi važeći datum od 1900. do 2100, vreme i UTC pomak između −12:00 i +14:00.',
        utc: 'Vreme za račun',
        julian: 'Julijanski datum',
        longitude: 'Prividna ekliptička dužina',
        position: 'Položaj u tropskom zodijaku',
        boundary: 'Udaljenost od najbliže granice znaka',
        caution: 'Vrednost je blizu granice. Proveri znak u preciznijim efemeridama.',
        inSign: (degrees, sign) => `${degrees}° od početka znaka ${sign}`
    },
    en: {
        locale: 'en-GB',
        signs: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
        invalid: 'Enter a valid date from 1900 to 2100, a time, and a UTC offset between −12:00 and +14:00.',
        utc: 'Time used for the calculation',
        julian: 'Julian date',
        longitude: 'Apparent ecliptic longitude',
        position: 'Position in the tropical zodiac',
        boundary: 'Distance to the nearest sign boundary',
        caution: 'This value is close to a boundary. Check the sign against a higher-precision ephemeris.',
        inSign: (degrees, sign) => `${degrees}° into ${sign}`
    }
};

function parseSolarInstant(date, time, offset) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
    const year = Number(date.slice(0, 4));
    if (year < 1900 || year > 2100) return null;

    const wallClock = `${date}T${time}:00.000Z`;
    const local = new Date(wallClock);
    if (!Number.isFinite(local.getTime()) || local.toISOString() !== wallClock) return null;

    const parts = /^([+-])(\d{2}):([0-5]\d)$/.exec(offset.trim().replace('−', '-'));
    if (!parts) return null;
    const minutes = (Number(parts[2]) * 60 + Number(parts[3])) * (parts[1] === '-' ? -1 : 1);
    if (minutes < -720 || minutes > 840) return null;
    return new Date(local.getTime() - minutes * 60000);
}

function solarPosition(instant) {
    // US Naval Observatory, Computing Approximate Solar Coordinates.
    const julianDate = instant.getTime() / 86400000 + 2440587.5;
    const days = julianDate - 2451545.0;
    const normalize = degrees => (degrees % 360 + 360) % 360;
    const anomaly = normalize(357.529 + 0.98560028 * days) * Math.PI / 180;
    const meanLongitude = normalize(280.459 + 0.98564736 * days);
    const longitude = normalize(meanLongitude + 1.915 * Math.sin(anomaly) + 0.020 * Math.sin(2 * anomaly));
    const sign = Math.floor(longitude / 30);
    const withinSign = longitude - sign * 30;
    const boundary = Math.min(withinSign, 30 - withinSign);
    return {julianDate, longitude, sign, withinSign, boundary};
}

function startSolarTool(form) {
    const copy = solarLabels[document.documentElement.lang] || solarLabels.en;
    const fields = form.elements;
    const error = document.getElementById('solar-error');
    const result = document.getElementById('solar-result');
    const caution = document.getElementById('solar-caution');
    const angle = new Intl.NumberFormat(copy.locale, {minimumFractionDigits: 2, maximumFractionDigits: 2});
    const julian = new Intl.NumberFormat(copy.locale, {useGrouping: false, maximumFractionDigits: 5});
    const utc = new Intl.DateTimeFormat(copy.locale, {
        dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC', hourCycle: 'h23'
    });
    // Keep rounded angles inside the range for their displayed circle or sector.
    const roundInRange = (value, upper) => angle.format(Math.min(value, upper - 0.01));

    function calculate() {
        const instant = parseSolarInstant(fields.date.value, fields.time.value, fields.offset.value);
        if (!instant) {
            error.textContent = copy.invalid;
            result.hidden = true;
            return;
        }
        error.textContent = '';
        const position = solarPosition(instant);
        const rows = [
            [copy.utc, `${utc.format(instant)} UTC`],
            [copy.julian, julian.format(position.julianDate)],
            [copy.longitude, `${roundInRange(position.longitude, 360)}°`],
            [copy.position, copy.inSign(roundInRange(position.withinSign, 30), copy.signs[position.sign])],
            [copy.boundary, `${angle.format(position.boundary)}°`]
        ];
        document.getElementById('solar-values').replaceChildren(...rows.map(([key, value]) => {
            const row = document.createElement('div');
            const term = document.createElement('dt');
            const description = document.createElement('dd');
            term.textContent = key;
            description.textContent = value;
            row.append(term, description);
            return row;
        }));
        caution.textContent = position.boundary < 0.05 ? copy.caution : '';
        result.hidden = false;
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        calculate();
    });
    form.addEventListener('input', () => {
        result.hidden = true;
        error.textContent = '';
    });
    for (const button of form.querySelectorAll('[data-solar-example]')) {
        button.addEventListener('click', () => {
            [fields.date.value, fields.time.value, fields.offset.value] = solarExamples[button.dataset.solarExample];
            calculate();
        });
    }
    form.hidden = false;
    calculate();
}

if (typeof document !== 'undefined') {
    const form = document.getElementById('solar-form');
    if (form) startSolarTool(form);
}
