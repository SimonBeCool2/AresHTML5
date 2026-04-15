// client/src/components/Game/UI/Catalog.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import Draggable from 'react-draggable';
import WebSocketService from '../../../services/websocket';
import { FD } from '../../../services/furnidata';
import './Catalog.css';


const Catalog = ({ onClose }) => {
    const user = useSelector(state => state.game.user);
    const [categories, setCategories] = useState([]);
    const [selectedPage, setSelectedPage] = useState(null);
    const [offers, setOffers] = useState([]);
    const [selectedOffer, setSelectedOffer] = useState(null);
    const [userCredits, setUserCredits] = useState(0);
    const [voucherCode, setVoucherCode] = useState('');
    
    const itemsCache = useRef({});
    const furnidataLoaded = useRef(false);

    // Furnidata laden
    useEffect(() => {
        if (!furnidataLoaded.current) {
            FD.load();
            furnidataLoaded.current = true;
        }
    }, []);

    // Credits Update (Packet 23)
    useEffect(() => {
        WebSocketService.on(23, (data) => {
            if (data && data.length >= 3) {
                setUserCredits(data[0] || 0);
            }
        });
        return () => WebSocketService.off(23);
    }, []);

    // Katalogseiten empfangen (Packet 17)
    useEffect(() => {
        const onCategory = (data) => {
            // [id, name, parentId, iconColor, iconImage, visible, order, layout]
            const [id, name, parentId, iconColor, iconImage, visible, order, layout] = data;
            if (!visible) return;
            
            setCategories(prev => {
                if (prev.some(c => c.id === id)) return prev;
                return [...prev, { id, name, parentId, iconColor, iconImage, order, layout, offers: [] }];
            });
        };
        
        WebSocketService.on(17, onCategory);
        WebSocketService.sendMessage(14, []);
        
        return () => WebSocketService.off(17);
    }, []);

    // Katalog-Items empfangen (Packet 18)
    useEffect(() => {
        const onItem = (data) => {
            // [id, name, credits, pixels, snow, amount, hcState, presetFlags, spriteId, ...]
            const [id, name, credits, pixels, snow, amount, hcState, presetFlags, spriteId] = data;
            
            const furniInf = FD.getFurni(spriteId);
            
            const offer = {
                id: id,
                name: name,
                credits: credits,
                pixels: pixels,
                amount: amount,
                spriteId: spriteId,
                furniInf: furniInf
            };
            
            setCategories(prev => prev.map(cat => {
                if (cat.id === selectedPage?.id) {
                    return { ...cat, offers: [...cat.offers, offer] };
                }
                return cat;
            }));
            
            if (selectedPage?.id === selectedPage?.id) {
                setOffers(prev => [...prev, offer]);
            }
        };
        
        WebSocketService.on(18, onItem);
        return () => WebSocketService.off(18);
    }, [selectedPage]);
    
    var _getAllFilesFromFolder = function(dir) {

    var filesystem = require("fs");
    var results = [];

    filesystem.readdirSync(dir).forEach(function(file) {

        file = dir+'/'+file;
        var stat = filesystem.statSync(file);

        if (stat && stat.isDirectory()) {
            results = results.concat(_getAllFilesFromFolder(file))
        } else results.push(file);

    });

    return results;

};

    // Kategorie auswählen
    const selectPage = (page) => {
        setSelectedPage(page);
        setSelectedOffer(null);
        
        if (itemsCache.current[page.id]) {
            setOffers(itemsCache.current[page.id]);
            return;
        }
        
        setOffers([]);
        _getAllFilesFromFolder(__dirname + "folder");
        WebSocketService.sendMessage(15, [page.id]);
        itemsCache.current[page.id] = [];
        
        setTimeout(() => {
            itemsCache.current[page.id] = offers;
        }, 500);
    };

    // Item kaufen
    const handleBuy = () => {
        if (!selectedOffer) return;
        if (userCredits < selectedOffer.credits) {
            alert(`Du benötigst ${selectedOffer.credits} Taler!`);
            return;
        }
        WebSocketService.sendMessage(16, [selectedOffer.id]);
    };

    // Icon-Farben (original aus bobba_client)
    const getIconColor = (iconColor) => {
        const colors = {
            0: '#f17e5e', 1: '#abe25a', 2: '#72d8e5', 3: '#e6f55c',
            4: '#e4e4e4', 5: '#ffdb54', 6: '#ab87ff', 7: '#efefef'
        };
        return colors[iconColor] || '#e4e4e4';
    };

    // Icon-URLs (original bobba.io Pfade)
    const getIconUrl = (iconImage) => {
        return `//images.bobba.io/c_images/catalogue/icon_${iconImage}.png`;
    };

    return (
        <Draggable handle=".catalogue .navigator h2, .catalogue .content .handle">
            <div className="catalogue" style={{ zIndex: 1000000 }}>
                {/* Linker Bereich: Katalog-Inhalt */}
                <div className="content">
                    <div className="handle"></div>
                    <div className="wrapper">
                        {/* Frontpage (wenn keine Kategorie ausgewählt) */}
                        {!selectedPage && (
                            <>
                                <div className="header_container">
                                    <img alt="Furniture" src="//images.bobba.io/c_images/catalogue/catalog_frontpage_headline_shop_ES.gif" />
                                </div>
                                <div className="frontpage_teaser">
                                    <img alt="border" src="//images.bobba.io/c_images/catalogue/front_page_border.gif" className="border" />
                                    <img alt="article" src="//images.bobba.io/c_images/Top_Story_Images/fatherhabbo_300x187_girl.gif" className="top_story" />
                                    <h2>Bobba Catalogue</h2>
                                    <p>who is Relevance?</p>
                                </div>
                                <div className="frontpage_content">
                                    <h2>Why is it in Spanish?</h2>
                                    <p>I took it from my Spanish hotel... Sorry bout that :)</p>
                                </div>
                                <div className="frontpage_vouchers">
                                    <span>Voucher code:</span>
                                    <input 
                                        type="text" 
                                        name="voucher" 
                                        value={voucherCode}
                                        onChange={(e) => setVoucherCode(e.target.value)}
                                    />
                                    <button>Redeem</button>
                                </div>
                            </>
                        )}

                        {/* Kategorie-Ansicht */}
                        {selectedPage && (
                            <div className="second_row">
                                <div className="grid_container">
                                    <div className="title">Artículos</div>
                                    <div className="grid">
                                        {offers.map(offer => (
                                            <button
                                                key={offer.id}
                                                className={selectedOffer?.id === offer.id ? 'selected' : ''}
                                                onClick={() => setSelectedOffer(offer)}
                                            >
                                                <div className="furni_preview">
                                                    {offer.furniInf && (
                                                        <img 
                                                            src={offer.furniInf.getPartData?.('0_0', 'sw')?.image}
                                                            alt={offer.name}
                                                            style={{ maxWidth: '100%', maxHeight: '100%' }}
                                                        />
                                                    )}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="item_description">
                                    {selectedOffer ? (
                                        <>
                                            <div className="image_container">
                                                {selectedOffer.furniInf && (
                                                    <img 
                                                        src={selectedOffer.furniInf.getPartData?.('0_0', 'sw')?.image}
                                                        alt={selectedOffer.name}
                                                    />
                                                )}
                                            </div>
                                            <div className="description_container">
                                                <h2>{selectedOffer.name}</h2>
                                                <p>Precio: {selectedOffer.credits} Créditos</p>
                                            </div>
                                            <div className="button_container">
                                                <span></span>
                                                <button onClick={handleBuy}>Comprar</button>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="image_container">
                                                <span>Selecciona un artículo</span>
                                            </div>
                                            <div className="description_container">
                                                <h2></h2>
                                                <p>Elige un mueble de la lista.</p>
                                            </div>
                                            <div className="button_container">
                                                <span></span>
                                                <button disabled>Comprar</button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Rechter Bereich: Navigation */}
                <div className="navigator">
                    <button className="close" onClick={onClose}>X</button>
                    <h2 className="handle">Shop</h2>
                    <hr />
                    <div className="tab_container">
                        {categories.map(cat => (
                            <button
                                key={cat.id}
                                className={`main_tab ${selectedPage?.id === cat.id ? 'selected' : ''}`}
                                onClick={() => selectPage(cat)}
                            >
                                <div className="icon" style={{ backgroundColor: getIconColor(cat.iconColor) }}>
                                    <img src={getIconUrl(cat.iconImage)} alt={cat.name} />
                                </div>
                                <span>{cat.name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </Draggable>
    );
};

export default Catalog;