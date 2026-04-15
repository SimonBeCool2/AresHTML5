// client/src/services/furnidata.js
class FurniData {
    constructor() {
        this.furniMap = new Map();
        this.loaded = false;
    }

    async load() {
        if (this.loaded) return;
        
        try {
            // Lokale furnidata.xml laden
            const response = await fetch('/furnidata.xml');
            const xmlText = await response.text();
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
            
            const furnis = xmlDoc.getElementsByTagName('furnitype');
            for (let i = 0; i < furnis.length; i++) {
                const furni = furnis[i];
                const id = parseInt(furni.getAttribute('id'));
                const name = furni.getAttribute('name');
                
                const parts = {};
                const partElements = furni.getElementsByTagName('part');
                for (let j = 0; j < partElements.length; j++) {
                    const part = partElements[j];
                    const partId = part.getAttribute('id');
                    const directions = part.getElementsByTagName('direction');
                    
                    parts[partId] = {};
                    for (let k = 0; k < directions.length; k++) {
                        const dir = directions[k];
                        const dirId = dir.getAttribute('id');
                        const image = dir.getAttribute('image');
                        
                        // Lokaler Pfad für Bilder
                        const localImage = `/images/dcr/hof_furni/${name}/${image}`;
                        
                        parts[partId][dirId] = {
                            width: parseInt(dir.getAttribute('width')),
                            height: parseInt(dir.getAttribute('height')),
                            image: localImage,
                            polygon: dir.getAttribute('polygon'),
                            ox: parseInt(dir.getAttribute('ox') || 0),
                            oy: parseInt(dir.getAttribute('oy') || 0)
                        };
                    }
                }
                
                this.furniMap.set(id, {
                    id, name, parts,
                    getPartData: (partId, dir) => {
                        return parts[partId]?.[dir] || parts[partId]?.['sw'] || null;
                    },
                    getMarginTop: (partId, dir) => 0
                });
            }
            
            this.loaded = true;
            console.log('Furnidata geladen:', this.furniMap.size, 'Möbel');
        } catch (error) {
            console.error('Fehler beim Laden der furnidata:', error);
        }
    }

    getFurni(id) {
        return this.furniMap.get(parseInt(id));
    }
}

export const FD = new FurniData();