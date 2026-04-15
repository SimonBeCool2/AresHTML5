// client/src/components/Game/Room/Furniture.jsx
import React, { useEffect, useRef } from 'react';
import { FD } from '../../../services/furnidata';

const Furniture = ({ data, onSelect, onRemove, onUpdate }) => {
    const elementRef = useRef(null);
    const svgRef = useRef(null);

    useEffect(() => {
        if (!svgRef.current) return;
        
        const furniInf = FD.getFurni(data.itemId);
        if (!furniInf) return;
        
        const partId = "0_0";
        const dir = data.dir || "sw";
        const partData = furniInf.getPartData(partId, dir);
        
        // SVG erstellen
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', `${partData.width}px`);
        svg.setAttribute('height', `${partData.height}px`);
        svg.setAttribute('class', `furniture furni${data.itemId} furniu${data.id}`);
        svg.setAttribute('fid', data.itemId);
        svg.setAttribute('ufid', data.id);
        
        // Defs mit ClipPath
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
        clipPath.setAttribute('id', `furni${data.itemId}_${data.id}Clip`);
        clipPath.setAttribute('class', 'clipf');
        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polygon.setAttribute('points', partData.polygon);
        clipPath.appendChild(polygon);
        defs.appendChild(clipPath);
        
        // Image
        const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        image.setAttribute('xlink:href', partData.image);
        image.setAttribute('x', '0');
        image.setAttribute('y', '0');
        image.setAttribute('height', `${partData.height}px`);
        image.setAttribute('width', `${partData.width}px`);
        image.setAttribute('class', 'furnisvg');
        image.style.clipPath = `url(#furni${data.itemId}_${data.id}Clip)`;
        
        svg.appendChild(defs);
        svg.appendChild(image);
        
        // Position berechnen
        const left = (data.x * 64 + data.y * 64) / 2;
        const top = (data.y * 32 - data.x * 32) / 2 - (data.z * 4);
        
        svg.style.position = 'absolute';
        svg.style.left = `${left}px`;
        svg.style.top = `${top}px`;
        svg.style.zIndex = 1500000 + data.y * 10000 - data.x * 10000 + (data.z * 100);
        svg.style.marginTop = `${furniInf.getMarginTop(partId, dir) + (partData.oy || 0)}px`;
        svg.style.marginLeft = `${partData.ox || 0}px`;
        
        // Klick Event - sendet Event an Parent
        image.addEventListener('click', (event) => {
            event.stopPropagation();
            console.log('🪑 Möbel geklickt:', data);
            
            // Rufe onSelect Callback auf
            if (onSelect) {
                onSelect(data);
            }
            
            // Sende globales Event für Game.jsx
            window.dispatchEvent(new CustomEvent('furniSelected', { 
                detail: { ...data, furniInf } 
            }));
        });
        
        image.addEventListener('dblclick', (event) => {
            event.stopPropagation();
            console.log(`📦 Möbel doppelgeklickt: ${data.id}`);
            
            // Sende doppelklick Event
            window.dispatchEvent(new CustomEvent('furniDoubleClicked', { 
                detail: data 
            }));
        });
        
        // Context Menu (Rechtsklick) für Aufheben
        image.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            event.stopPropagation();
            console.log(`🗑️ Möbel Rechtsklick: ${data.id}`);
            
            window.dispatchEvent(new CustomEvent('furniPickup', { 
                detail: data 
            }));
        });
        
        svgRef.current.innerHTML = '';
        svgRef.current.appendChild(svg);
        
    }, [data.x, data.y, data.z, data.dir, data.itemId, data.id, onSelect]);

    return (
        <div ref={elementRef} style={{ position: 'absolute' }}>
            <div ref={svgRef} />
        </div>
    );
};

export default Furniture;