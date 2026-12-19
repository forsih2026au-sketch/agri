import type {
  AdminActivityLog,
  AppNotification,
  CropStorageProfile,
  CustomerOrder,
  Farmer,
  FarmerRequest,
  HarvestRecord,
  LossRecord,
  ProduceBatch,
  Product,
  QualityInspection,
  SpoilageAssessment,
  StorageAlert,
  StorageCompartment,
  StorageReading,
  TransportAssignment,
  Vehicle,
  Warehouse,
} from '../src/types.ts';
import {
  allocateBatchesFEFO,
  computeShelfLifeRisk,
  daysUntil,
  evaluateStorageCondition,
  generateBatchId,
} from '../src/lib/domain.ts';

export interface DatabaseState {
  farmers: Farmer[];
  farmerRequests: FarmerRequest[];
  harvestRecords: HarvestRecord[];
  produceBatches: ProduceBatch[];
  vehicles: Vehicle[];
  transportAssignments: TransportAssignment[];
  warehouses: Warehouse[];
  storageCompartments: StorageCompartment[];
  storageReadings: StorageReading[];
  storageAlerts: StorageAlert[];
  cropStorageProfiles: CropStorageProfile[];
  qualityInspections: QualityInspection[];
  spoilageAssessments: SpoilageAssessment[];
  customerOrders: CustomerOrder[];
  lossRecords: LossRecord[];
  notifications: AppNotification[];
  activityLogs: AdminActivityLog[];
  products: Product[];
}

const IMG_TOMATO = '/src/assets/images/produce_tomato_basket_1797639557909.jpg';
const IMG_CHILLI = '/src/assets/images/produce_green_chilli_1797639558253.jpg';
const IMG_GREENS = '/src/assets/images/produce_leafy_greens_1797639558992.jpg';
const IMG_FRUITS = '/src/assets/images/produce_mango_fruits_1797639558890.jpg';
const IMG_ROOTS = '/src/assets/images/produce_root_harvest_1797639559362.jpg';

function isoDaysFromNow(offsetDays: number, hour = 9): string {
  const d = new Date('2026-12-18T00:00:00.000Z');
  d.setUTCDate(d.getUTCDate() + offsetDays);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
}

function ymdDaysFromNow(offsetDays: number): string {
  return isoDaysFromNow(offsetDays).slice(0, 10);
}

export function createCropStorageProfiles(): CropStorageProfile[] {
  return [
    { crop: 'Tomato', category: 'vegetable', minTempC: 12, maxTempC: 15, idealTempC: 13, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 87, baseShelfLifeDays: 10, ethyleneSensitive: true, notes: 'Chilling injury occurs below 10°C; keep away from ethylene emitters.' },
    { crop: 'Onion', category: 'vegetable', minTempC: 0, maxTempC: 4, idealTempC: 2, minHumidityPct: 65, maxHumidityPct: 70, idealHumidityPct: 68, baseShelfLifeDays: 45, ethyleneSensitive: false, notes: 'Requires low humidity and strong air circulation to prevent neck rot.' },
    { crop: 'Potato', category: 'vegetable', minTempC: 7, maxTempC: 11, idealTempC: 10, minHumidityPct: 88, maxHumidityPct: 93, idealHumidityPct: 90, baseShelfLifeDays: 40, ethyleneSensitive: false, notes: 'Dark storage prevents greening and solanine buildup.' },
    { crop: 'Brinjal', category: 'vegetable', minTempC: 10, maxTempC: 12, idealTempC: 11, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 92, baseShelfLifeDays: 7, ethyleneSensitive: true, notes: 'Sensitive to cold pitting below 9°C; gentle crate stacking advised.' },
    { crop: 'Green chilli', category: 'vegetable', minTempC: 7, maxTempC: 10, idealTempC: 8, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 92, baseShelfLifeDays: 9, ethyleneSensitive: false, notes: 'Avoid condensation droplets inside crates to slow stem mold.' },
    { crop: 'Carrot', category: 'vegetable', minTempC: 0, maxTempC: 2, idealTempC: 1, minHumidityPct: 95, maxHumidityPct: 98, idealHumidityPct: 96, baseShelfLifeDays: 28, ethyleneSensitive: true, notes: 'Ethylene exposure induces bitter isocoumarin flavor.' },
    { crop: 'Cabbage', category: 'vegetable', minTempC: 0, maxTempC: 2, idealTempC: 1, minHumidityPct: 95, maxHumidityPct: 98, idealHumidityPct: 96, baseShelfLifeDays: 24, ethyleneSensitive: true, notes: 'High RH prevents outer leaf wilting and yellowing.' },
    { crop: 'Cauliflower', category: 'vegetable', minTempC: 0, maxTempC: 2, idealTempC: 1, minHumidityPct: 95, maxHumidityPct: 98, idealHumidityPct: 96, baseShelfLifeDays: 14, ethyleneSensitive: true, notes: 'Protect curds from bruising and light browning.' },
    { crop: 'Beans', category: 'vegetable', minTempC: 4, maxTempC: 7, idealTempC: 5, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 93, baseShelfLifeDays: 7, ethyleneSensitive: true, notes: 'Prone to russeting below 4°C; rapid hydro-cooling helps.' },
    { crop: "Lady's finger", category: 'vegetable', minTempC: 7, maxTempC: 10, idealTempC: 8, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 92, baseShelfLifeDays: 6, ethyleneSensitive: true, notes: 'Chilling injury causes surface discoloration below 7°C.' },
    { crop: 'Spinach', category: 'vegetable', minTempC: 0, maxTempC: 2, idealTempC: 1, minHumidityPct: 95, maxHumidityPct: 98, idealHumidityPct: 96, baseShelfLifeDays: 5, ethyleneSensitive: true, notes: 'High respiration leafy green; needs rapid pre-cooling.' },
    { crop: 'Bottle gourd', category: 'vegetable', minTempC: 10, maxTempC: 12, idealTempC: 11, minHumidityPct: 88, maxHumidityPct: 93, idealHumidityPct: 90, baseShelfLifeDays: 10, ethyleneSensitive: false, notes: 'Avoid stacking pressure that damages soft skin.' },
    { crop: 'Bitter gourd', category: 'vegetable', minTempC: 10, maxTempC: 12, idealTempC: 11, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 88, baseShelfLifeDays: 8, ethyleneSensitive: true, notes: 'Yellowing accelerates above 15°C or near ripe fruits.' },
    { crop: 'Capsicum', category: 'vegetable', minTempC: 7, maxTempC: 10, idealTempC: 8, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 92, baseShelfLifeDays: 12, ethyleneSensitive: true, notes: 'Ideal balanced cold-chain stability for retail crates.' },
    { crop: 'Cucumber', category: 'vegetable', minTempC: 10, maxTempC: 12, idealTempC: 11, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 93, baseShelfLifeDays: 9, ethyleneSensitive: true, notes: 'Very sensitive to ethylene-induced yellowing.' },
    { crop: 'Apple', category: 'fruit', minTempC: 0, maxTempC: 2, idealTempC: 1, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 92, baseShelfLifeDays: 42, ethyleneSensitive: false, notes: 'Strong ethylene producer; isolate from leafy greens.' },
    { crop: 'Banana', category: 'fruit', minTempC: 13, maxTempC: 15, idealTempC: 14, minHumidityPct: 88, maxHumidityPct: 93, idealHumidityPct: 90, baseShelfLifeDays: 8, ethyleneSensitive: true, notes: 'Peel turns grey below 12°C due to chilling damage.' },
    { crop: 'Mango', category: 'fruit', minTempC: 10, maxTempC: 13, idealTempC: 12, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 88, baseShelfLifeDays: 12, ethyleneSensitive: true, notes: 'Uniform ripening above 18°C; store cool for retail pacing.' },
    { crop: 'Orange', category: 'fruit', minTempC: 3, maxTempC: 8, idealTempC: 5, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 88, baseShelfLifeDays: 28, ethyleneSensitive: false, notes: 'Ventilated cartons prevent citrus blue mold.' },
    { crop: 'Papaya', category: 'fruit', minTempC: 9, maxTempC: 12, idealTempC: 10, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 88, baseShelfLifeDays: 8, ethyleneSensitive: true, notes: 'Store individually cushioned to minimize bruise spots.' },
    { crop: 'Watermelon', category: 'fruit', minTempC: 10, maxTempC: 15, idealTempC: 12, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 87, baseShelfLifeDays: 16, ethyleneSensitive: true, notes: 'Avoid wet rinds during transit and stacking.' },
    { crop: 'Grapes', category: 'fruit', minTempC: 0, maxTempC: 2, idealTempC: 1, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 93, baseShelfLifeDays: 18, ethyleneSensitive: false, notes: 'Maintain cold chain without breaks to prevent shatter.' },
    { crop: 'Pomegranate', category: 'fruit', minTempC: 5, maxTempC: 7, idealTempC: 6, minHumidityPct: 90, maxHumidityPct: 95, idealHumidityPct: 92, baseShelfLifeDays: 32, ethyleneSensitive: false, notes: 'Long shelf-life fruit when rind remains intact.' },
    { crop: 'Guava', category: 'fruit', minTempC: 8, maxTempC: 10, idealTempC: 9, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 88, baseShelfLifeDays: 8, ethyleneSensitive: true, notes: 'Delicate skin; handle in single-layer foam trays.' },
    { crop: 'Pineapple', category: 'fruit', minTempC: 7, maxTempC: 10, idealTempC: 8, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 87, baseShelfLifeDays: 12, ethyleneSensitive: false, notes: 'Store upright in ventilated crates for crown health.' },
    { crop: 'Mosambi', category: 'fruit', minTempC: 5, maxTempC: 8, idealTempC: 6, minHumidityPct: 85, maxHumidityPct: 90, idealHumidityPct: 87, baseShelfLifeDays: 24, ethyleneSensitive: false, notes: 'Low-acid citrus suited for moderate cold rooms.' },
  ];
}

export function createProducts(): Product[] {
  return [
    // Vegetables (15)
    { id: 'PRD-TOM', name: 'Vine Tomato', cropKey: 'Tomato', category: 'vegetable', pricePerUnit: 38, originalPrice: 48, unitLabel: '1 kg', unitKgEquivalent: 1, description: 'Firm, sun-ripened hybrid tomatoes harvested at morning break for crisp salads and rich curries.', imageUrl: IMG_TOMATO, imagePosition: 'center', accentTone: '#F8ECE8', featuredGroup: 'featured_veg', nutrition: { calories: '18 kcal/100g', fiber: '1.2 g', vitamin: 'Vitamin C (23%)', minerals: 'Potassium, Lycopene' } },
    { id: 'PRD-ONI', name: 'Red Onion', cropKey: 'Onion', category: 'vegetable', pricePerUnit: 42, originalPrice: 52, unitLabel: '1 kg', unitKgEquivalent: 1, description: 'Cured ruby-skinned onions with sharp aroma and tight dry outer scales for longer pantry life.', imageUrl: IMG_ROOTS, imagePosition: '50% 50%', accentTone: '#F4EAF0', featuredGroup: 'best_seller', nutrition: { calories: '40 kcal/100g', fiber: '1.7 g', vitamin: 'Vitamin C (12%)', minerals: 'Quercetin, Folate' } },
    { id: 'PRD-POT', name: 'Farm Potato', cropKey: 'Potato', category: 'vegetable', pricePerUnit: 34, originalPrice: 40, unitLabel: '1 kg', unitKgEquivalent: 1, description: 'Thin-skinned golden potatoes stored in dark ventilated vaults to prevent sprouting.', imageUrl: IMG_ROOTS, imagePosition: '12% 50%', accentTone: '#F5F0E4', featuredGroup: 'best_seller', nutrition: { calories: '77 kcal/100g', fiber: '2.2 g', vitamin: 'Vitamin B6 (15%)', minerals: 'Potassium, Iron' } },
    { id: 'PRD-BRJ', name: 'Purple Brinjal', cropKey: 'Brinjal', category: 'vegetable', pricePerUnit: 46, originalPrice: 56, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Glossy tender eggplant with low seed density, cushioned in single-layer harvest crates.', accentTone: '#F0ECF5', featuredGroup: 'featured_veg', nutrition: { calories: '25 kcal/100g', fiber: '3.0 g', vitamin: 'Vitamin K', minerals: 'Manganese, Nasunin' } },
    { id: 'PRD-CHL', name: 'Green Chilli', cropKey: 'Green chilli', category: 'vegetable', pricePerUnit: 28, originalPrice: 35, unitLabel: '250 g', unitKgEquivalent: 0.25, description: 'Slender, crisp farm chillies sorted for firm green stems and clean aromatic heat.', imageUrl: IMG_CHILLI, imagePosition: '20% 60%', accentTone: '#EAF3EB', featuredGroup: 'fresh_arrival', nutrition: { calories: '40 kcal/100g', fiber: '1.5 g', vitamin: 'Vitamin C (140%)', minerals: 'Beta-carotene' } },
    { id: 'PRD-CAR', name: 'Sweet Carrot', cropKey: 'Carrot', category: 'vegetable', pricePerUnit: 54, originalPrice: 65, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Crunchy high-humidity chilled carrots pulled with delicate sweetness and bright orange snap.', imageUrl: IMG_ROOTS, imagePosition: '88% 50%', accentTone: '#FAF0E6', featuredGroup: 'featured_veg', nutrition: { calories: '41 kcal/100g', fiber: '2.8 g', vitamin: 'Vitamin A (334%)', minerals: 'Potassium, Biotin' } },
    { id: 'PRD-CAB', name: 'Green Cabbage', cropKey: 'Cabbage', category: 'vegetable', pricePerUnit: 32, originalPrice: 40, unitLabel: '1 pc (~750 g)', unitKgEquivalent: 0.75, description: 'Tightly layered crisp cabbage heads kept at high humidity to protect outer leaves.', accentTone: '#ECF3EA', featuredGroup: 'seasonal', nutrition: { calories: '25 kcal/100g', fiber: '2.5 g', vitamin: 'Vitamin K (95%)', minerals: 'Folate, Vitamin C' } },
    { id: 'PRD-CAU', name: 'Snow Cauliflower', cropKey: 'Cauliflower', category: 'vegetable', pricePerUnit: 48, originalPrice: 60, unitLabel: '1 pc (~650 g)', unitKgEquivalent: 0.65, description: 'Compact creamy-white florets protected inside wrapper leaves right through transit.', accentTone: '#F2F3EE', featuredGroup: 'seasonal', nutrition: { calories: '25 kcal/100g', fiber: '2.0 g', vitamin: 'Vitamin C (77%)', minerals: 'Choline, Folate' } },
    { id: 'PRD-BEA', name: 'French Beans', cropKey: 'Beans', category: 'vegetable', pricePerUnit: 58, originalPrice: 70, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Tender stringless green beans snapped at peak crispness and hydro-cooled post-harvest.', imageUrl: IMG_GREENS, imagePosition: '85% 78%', accentTone: '#EAF2EA', featuredGroup: 'fresh_arrival', nutrition: { calories: '31 kcal/100g', fiber: '2.7 g', vitamin: 'Vitamin K (43%)', minerals: 'Folate, Silicon' } },
    { id: 'PRD-OKR', name: "Lady's Finger", cropKey: "Lady's finger", category: 'vegetable', pricePerUnit: 44, originalPrice: 54, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Soft-pod tender okra graded for uniform length without fibrous tips.', accentTone: '#ECF3E9', featuredGroup: 'featured_veg', nutrition: { calories: '33 kcal/100g', fiber: '3.2 g', vitamin: 'Vitamin C (38%)', minerals: 'Magnesium, Folate' } },
    { id: 'PRD-SPI', name: 'Fresh Spinach', cropKey: 'Spinach', category: 'vegetable', pricePerUnit: 26, originalPrice: 34, unitLabel: '1 bunch (250 g)', unitKgEquivalent: 0.25, description: 'Dark emerald baby-leaf spinach tied at dawn and chilled quickly at 1°C for peak crispness.', imageUrl: IMG_GREENS, imagePosition: '28% 45%', accentTone: '#E6F1E9', featuredGroup: 'fresh_arrival', nutrition: { calories: '23 kcal/100g', fiber: '2.2 g', vitamin: 'Vitamin K (604%)', minerals: 'Iron, Folate' } },
    { id: 'PRD-BTG', name: 'Bottle Gourd', cropKey: 'Bottle gourd', category: 'vegetable', pricePerUnit: 36, originalPrice: 45, unitLabel: '1 pc (~800 g)', unitKgEquivalent: 0.8, description: 'Light green hydrating lauki with silky thin skin ideal for comforting daily cooking.', accentTone: '#EFF4EC', featuredGroup: 'seasonal', nutrition: { calories: '14 kcal/100g', fiber: '0.5 g', vitamin: 'Vitamin C (17%)', minerals: 'Zinc, Potassium' } },
    { id: 'PRD-BTR', name: 'Bitter Gourd', cropKey: 'Bitter gourd', category: 'vegetable', pricePerUnit: 49, originalPrice: 58, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Crisp ridge-textured karela stored cool and ethylene-free to stay vibrant green.', accentTone: '#EBF2E8', featuredGroup: 'seasonal', nutrition: { calories: '17 kcal/100g', fiber: '2.8 g', vitamin: 'Vitamin C (140%)', minerals: 'Iron, Potassium' } },
    { id: 'PRD-CAP', name: 'Green Capsicum', cropKey: 'Capsicum', category: 'vegetable', pricePerUnit: 52, originalPrice: 64, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Thick-walled glossy bell peppers sorted for crunch, sweetness, and zero surface bruises.', imageUrl: IMG_CHILLI, imagePosition: '60% 45%', accentTone: '#EAF2EA', featuredGroup: 'featured_veg', nutrition: { calories: '20 kcal/100g', fiber: '1.7 g', vitamin: 'Vitamin C (134%)', minerals: 'Vitamin B6, Folate' } },
    { id: 'PRD-CUC', name: 'Crisp Cucumber', cropKey: 'Cucumber', category: 'vegetable', pricePerUnit: 30, originalPrice: 38, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Hydrating garden cucumbers chilled gently to retain firm snap and clean sweetness.', imageUrl: IMG_GREENS, imagePosition: '75% 48%', accentTone: '#EBF3EE', featuredGroup: 'best_seller', nutrition: { calories: '15 kcal/100g', fiber: '0.5 g', vitamin: 'Vitamin K (20%)', minerals: 'Potassium, Silica' } },
    // Fruits (11)
    { id: 'PRD-APP', name: 'Shimla Apple', cropKey: 'Apple', category: 'fruit', pricePerUnit: 175, originalPrice: 210, unitLabel: '1 kg', unitKgEquivalent: 1, description: 'Crisp orchard apples stored in dedicated low-temperature cold rooms isolated from greens.', accentTone: '#F7ECEA', featuredGroup: 'best_seller', nutrition: { calories: '52 kcal/100g', fiber: '2.4 g', vitamin: 'Vitamin C (8%)', minerals: 'Potassium, Pectin' } },
    { id: 'PRD-BAN', name: 'Robusta Banana', cropKey: 'Banana', category: 'fruit', pricePerUnit: 48, originalPrice: 58, unitLabel: '1 dozen (~1 kg)', unitKgEquivalent: 1, description: 'Naturally ripened bunches paced at 14°C to prevent chilling specks and preserve aroma.', accentTone: '#FBF5E3', featuredGroup: 'best_seller', nutrition: { calories: '89 kcal/100g', fiber: '2.6 g', vitamin: 'Vitamin B6 (20%)', minerals: 'Potassium, Magnesium' } },
    { id: 'PRD-MAN', name: 'Golden Mango', cropKey: 'Mango', category: 'fruit', pricePerUnit: 195, originalPrice: 240, unitLabel: '1 kg', unitKgEquivalent: 1, description: 'Aromatic sweet mangoes handled in cushioned trays with temperature-paced ripening logs.', imageUrl: IMG_FRUITS, imagePosition: '22% 55%', accentTone: '#FAF2DF', featuredGroup: 'featured_fruit', nutrition: { calories: '60 kcal/100g', fiber: '1.6 g', vitamin: 'Vitamin C (60%)', minerals: 'Vitamin A, Folate' } },
    { id: 'PRD-ORA', name: 'Nagpur Orange', cropKey: 'Orange', category: 'fruit', pricePerUnit: 96, originalPrice: 118, unitLabel: '1 kg', unitKgEquivalent: 1, description: 'Juicy thin-peel citrus fruits graded for high brix sweetness and intact rind.', imageUrl: IMG_FRUITS, imagePosition: '88% 55%', accentTone: '#FAF0E2', featuredGroup: 'featured_fruit', nutrition: { calories: '47 kcal/100g', fiber: '2.4 g', vitamin: 'Vitamin C (88%)', minerals: 'Calcium, Potassium' } },
    { id: 'PRD-PAP', name: 'Ripe Papaya', cropKey: 'Papaya', category: 'fruit', pricePerUnit: 62, originalPrice: 76, unitLabel: '1 pc (~1 kg)', unitKgEquivalent: 1, description: 'Honey-sweet orange flesh papaya shipped gently in padded single-row crates.', accentTone: '#F9EFE5', featuredGroup: 'seasonal', nutrition: { calories: '43 kcal/100g', fiber: '1.7 g', vitamin: 'Vitamin C (101%)', minerals: 'Papain, Folate' } },
    { id: 'PRD-WAT', name: 'Kiran Watermelon', cropKey: 'Watermelon', category: 'fruit', pricePerUnit: 78, originalPrice: 95, unitLabel: '1 pc (~2 kg)', unitKgEquivalent: 2, description: 'Deep crimson refreshing watermelon checked for maturity thump and dry rind.', accentTone: '#F8ECEC', featuredGroup: 'seasonal', nutrition: { calories: '30 kcal/100g', fiber: '0.4 g', vitamin: 'Vitamin C (13%)', minerals: 'Lycopene, Citrulline' } },
    { id: 'PRD-GRP', name: 'Seedless Grapes', cropKey: 'Grapes', category: 'fruit', pricePerUnit: 118, originalPrice: 140, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Crunchy sweet green table grapes transported inside unbroken cold chain.', accentTone: '#EDF3EA', featuredGroup: 'fresh_arrival', nutrition: { calories: '69 kcal/100g', fiber: '0.9 g', vitamin: 'Vitamin K (18%)', minerals: 'Resveratrol, Copper' } },
    { id: 'PRD-POM', name: 'Ruby Pomegranate', cropKey: 'Pomegranate', category: 'fruit', pricePerUnit: 165, originalPrice: 198, unitLabel: '1 kg', unitKgEquivalent: 1, description: 'Heavy jewel-red Bhagwa pomegranates packed with deep sweet arils and antioxidants.', imageUrl: IMG_FRUITS, imagePosition: '55% 52%', accentTone: '#F6E8EA', featuredGroup: 'featured_fruit', nutrition: { calories: '83 kcal/100g', fiber: '4.0 g', vitamin: 'Vitamin C (17%)', minerals: 'Potassium, Folate' } },
    { id: 'PRD-GUA', name: 'Orchard Guava', cropKey: 'Guava', category: 'fruit', pricePerUnit: 74, originalPrice: 90, unitLabel: '500 g', unitKgEquivalent: 0.5, description: 'Fragrant crisp-flesh guavas selected at firm-ripe maturity for balanced sweetness.', accentTone: '#EEF3E8', featuredGroup: 'fresh_arrival', nutrition: { calories: '68 kcal/100g', fiber: '5.4 g', vitamin: 'Vitamin C (380%)', minerals: 'Potassium, Lycopene' } },
    { id: 'PRD-PIN', name: 'Queen Pineapple', cropKey: 'Pineapple', category: 'fruit', pricePerUnit: 88, originalPrice: 110, unitLabel: '1 pc (~1.2 kg)', unitKgEquivalent: 1.2, description: 'Golden tangy-sweet pineapples stored upright to keep crown foliage lively.', accentTone: '#FAF4E0', featuredGroup: 'seasonal', nutrition: { calories: '50 kcal/100g', fiber: '1.4 g', vitamin: 'Vitamin C (79%)', minerals: 'Bromelain, Manganese' } },
    { id: 'PRD-MOS', name: 'Sweet Mosambi', cropKey: 'Mosambi', category: 'fruit', pricePerUnit: 84, originalPrice: 102, unitLabel: '1 kg', unitKgEquivalent: 1, description: 'Refreshing low-acid sweet lime ideal for fresh morning juice and daily hydration.', accentTone: '#F4F5E6', featuredGroup: 'featured_fruit', nutrition: { calories: '43 kcal/100g', fiber: '1.9 g', vitamin: 'Vitamin C (83%)', minerals: 'Potassium, Copper' } },
  ];
}

export function createSeedDatabase(): DatabaseState {
  const cropStorageProfiles = createCropStorageProfiles();
  const profileMap = new Map(cropStorageProfiles.map((p) => [p.crop, p]));
  const products = createProducts();

  const farmers: Farmer[] = [
    { id: 'FRM-001', name: 'Ramesh Kumar', village: 'Chevella', district: 'Rangareddy', state: 'Telangana', phone: '+91 98480 11201', primaryCrops: ['Tomato', 'Green chilli'], farmSizeAcres: 6.5, registeredAt: '2025-11-12', lat: 17.3065, lng: 78.1361 },
    { id: 'FRM-002', name: 'Srinivas Reddy', village: 'Nalgonda', district: 'Nalgonda', state: 'Telangana', phone: '+91 98480 11202', primaryCrops: ['Green chilli', 'Mosambi'], farmSizeAcres: 8.2, registeredAt: '2025-11-15', lat: 17.0575, lng: 79.2684 },
    { id: 'FRM-003', name: 'Lakshmi Devi', village: 'Siddipet', district: 'Siddipet', state: 'Telangana', phone: '+91 98480 11203', primaryCrops: ['Brinjal', 'Okra'.replace('Okra', "Lady's finger")], farmSizeAcres: 4.8, registeredAt: '2025-11-18', lat: 18.1018, lng: 78.8520 },
    { id: 'FRM-004', name: 'Venkatesh Rao', village: 'Shankarpally', district: 'Rangareddy', state: 'Telangana', phone: '+91 98480 11204', primaryCrops: ['Spinach', 'Cucumber'], farmSizeAcres: 5.0, registeredAt: '2025-11-22', lat: 17.4562, lng: 78.1322 },
    { id: 'FRM-005', name: 'Anitha Kumari', village: 'Vikarabad', district: 'Vikarabad', state: 'Telangana', phone: '+91 98480 11205', primaryCrops: ['Potato', 'Carrot'], farmSizeAcres: 9.0, registeredAt: '2025-12-01', lat: 17.3383, lng: 77.9048 },
    { id: 'FRM-006', name: 'Prakash Goud', village: 'Sangareddy', district: 'Sangareddy', state: 'Telangana', phone: '+91 98480 11206', primaryCrops: ['Cabbage', 'Cauliflower'], farmSizeAcres: 7.4, registeredAt: '2025-12-05', lat: 17.6140, lng: 78.0818 },
    { id: 'FRM-007', name: 'Mahesh Naidu', village: 'Zaheerabad', district: 'Sangareddy', state: 'Telangana', phone: '+91 98480 11207', primaryCrops: ['Onion', 'Potato'], farmSizeAcres: 12.0, registeredAt: '2025-12-08', lat: 17.6815, lng: 77.6075 },
    { id: 'FRM-008', name: 'Padma Rani', village: 'Nizamabad', district: 'Nizamabad', state: 'Telangana', phone: '+91 98480 11208', primaryCrops: ['Mango', 'Pomegranate'], farmSizeAcres: 10.5, registeredAt: '2025-12-10', lat: 18.6725, lng: 78.0941 },
    { id: 'FRM-009', name: 'Kiran Reddy', village: 'Madanapalle', district: 'Annamayya', state: 'Andhra Pradesh', phone: '+91 98480 11209', primaryCrops: ['Tomato', 'Capsicum'], farmSizeAcres: 11.2, registeredAt: '2025-12-12', lat: 13.5503, lng: 78.5029 },
    { id: 'FRM-010', name: 'Sunitha Verma', village: 'Kurnool', district: 'Kurnool', state: 'Andhra Pradesh', phone: '+91 98480 11210', primaryCrops: ['Onion', 'Banana'], farmSizeAcres: 8.6, registeredAt: '2025-12-18', lat: 15.8281, lng: 78.0373 },
    { id: 'FRM-011', name: 'Narasimha Murthy', village: 'Bengaluru Rural', district: 'Bengaluru', state: 'Karnataka', phone: '+91 98480 11211', primaryCrops: ['Beans', 'Grapes'], farmSizeAcres: 6.0, registeredAt: '2025-12-20', lat: 13.0827, lng: 77.5877 },
    { id: 'FRM-012', name: 'Kavitha Reddy', village: 'Chevella', district: 'Rangareddy', state: 'Telangana', phone: '+91 98480 11212', primaryCrops: ['Bottle gourd', 'Bitter gourd'], farmSizeAcres: 5.2, registeredAt: '2026-01-03', lat: 17.319, lng: 78.151 },
    { id: 'FRM-013', name: 'Harish Yadav', village: 'Shankarpally', district: 'Rangareddy', state: 'Telangana', phone: '+91 98480 11213', primaryCrops: ['Tomato', 'Spinach'], farmSizeAcres: 4.1, registeredAt: '2026-01-07', lat: 17.448, lng: 78.144 },
    { id: 'FRM-014', name: 'Swathi Patel', village: 'Vikarabad', district: 'Vikarabad', state: 'Telangana', phone: '+91 98480 11214', primaryCrops: ['Guava', 'Papaya'], farmSizeAcres: 7.0, registeredAt: '2026-01-11', lat: 17.326, lng: 77.918 },
    { id: 'FRM-015', name: 'Rajeshwari Devi', village: 'Nalgonda', district: 'Nalgonda', state: 'Telangana', phone: '+91 98480 11215', primaryCrops: ['Watermelon', 'Mosambi'], farmSizeAcres: 9.8, registeredAt: '2026-01-15', lat: 17.069, lng: 79.281 },
    { id: 'FRM-016', name: 'Balaji Rao', village: 'Siddipet', district: 'Siddipet', state: 'Telangana', phone: '+91 98480 11216', primaryCrops: ['Cabbage', 'Beans'], farmSizeAcres: 6.3, registeredAt: '2026-01-20', lat: 18.088, lng: 78.842 },
    { id: 'FRM-017', name: 'Deepak Nair', village: 'Sangareddy', district: 'Sangareddy', state: 'Telangana', phone: '+91 98480 11217', primaryCrops: ['Capsicum', 'Cucumber'], farmSizeAcres: 4.5, registeredAt: '2026-01-28', lat: 17.624, lng: 78.095 },
    { id: 'FRM-018', name: 'Sarada Bai', village: 'Zaheerabad', district: 'Sangareddy', state: 'Telangana', phone: '+91 98480 11218', primaryCrops: ['Carrot', 'Potato'], farmSizeAcres: 8.0, registeredAt: '2026-02-02', lat: 17.674, lng: 77.622 },
    { id: 'FRM-019', name: 'Vamsi Krishna', village: 'Nizamabad', district: 'Nizamabad', state: 'Telangana', phone: '+91 98480 11219', primaryCrops: ['Orange', 'Pineapple'], farmSizeAcres: 10.0, registeredAt: '2026-02-09', lat: 18.661, lng: 78.105 },
    { id: 'FRM-020', name: 'Meena Sharma', village: 'Madanapalle', district: 'Annamayya', state: 'Andhra Pradesh', phone: '+91 98480 11220', primaryCrops: ['Tomato', 'Apple'], farmSizeAcres: 7.5, registeredAt: '2026-02-14', lat: 13.562, lng: 78.515 },
    { id: 'FRM-021', name: 'Govind Reddy', village: 'Kurnool', district: 'Kurnool', state: 'Andhra Pradesh', phone: '+91 98480 11221', primaryCrops: ['Papaya', 'Pomegranate'], farmSizeAcres: 9.2, registeredAt: '2026-02-19', lat: 15.841, lng: 78.051 },
    { id: 'FRM-022', name: 'Rekha Devi', village: 'Bengaluru Rural', district: 'Bengaluru', state: 'Karnataka', phone: '+91 98480 11222', primaryCrops: ['Cauliflower', 'Capsicum'], farmSizeAcres: 5.7, registeredAt: '2026-02-26', lat: 13.095, lng: 77.601 },
    { id: 'FRM-023', name: 'Suresh Babu', village: 'Chevella', district: 'Rangareddy', state: 'Telangana', phone: '+91 98480 11223', primaryCrops: ['Mango', 'Guava'], farmSizeAcres: 8.8, registeredAt: '2026-03-04', lat: 17.295, lng: 78.128 },
    { id: 'FRM-024', name: 'Nirmala Devi', village: 'Shankarpally', district: 'Rangareddy', state: 'Telangana', phone: '+91 98480 11224', primaryCrops: ['Brinjal', 'Bottle gourd'], farmSizeAcres: 3.9, registeredAt: '2026-03-11', lat: 17.465, lng: 78.121 },
    { id: 'FRM-025', name: 'Arjun Goud', village: 'Nalgonda', district: 'Nalgonda', state: 'Telangana', phone: '+91 98480 11225', primaryCrops: ['Banana', 'Watermelon'], farmSizeAcres: 11.4, registeredAt: '2026-03-19', lat: 17.049, lng: 79.259 },
  ];

  const warehouses: Warehouse[] = [
    { id: 'WH-HYD-01', name: 'Hyderabad Central Storage Facility', city: 'Hyderabad', district: 'Hyderabad', totalCapacityKg: 14000, managerName: 'Sandeep Kulkarni', lat: 17.3850, lng: 78.4867 },
    { id: 'WH-HYD-02', name: 'Bowenpally Cold Hub', city: 'Secunderabad', district: 'Hyderabad', totalCapacityKg: 10500, managerName: 'Divya Menon', lat: 17.4697, lng: 78.4832 },
    { id: 'WH-HYD-03', name: 'Gudimalkapur Produce Vault', city: 'Hyderabad', district: 'Rangareddy', totalCapacityKg: 9000, managerName: 'Raghavendra Rao', lat: 17.3728, lng: 78.4310 },
    { id: 'WH-SGR-04', name: 'Sangareddy Rural Packhouse', city: 'Sangareddy', district: 'Sangareddy', totalCapacityKg: 7500, managerName: 'Priya Nair', lat: 17.6140, lng: 78.0818 },
    { id: 'WH-NLG-05', name: 'Nalgonda Pre-Cooling Centre', city: 'Nalgonda', district: 'Nalgonda', totalCapacityKg: 6500, managerName: 'Karthik Reddy', lat: 17.0575, lng: 79.2684 },
  ];

  const rawCompartments: Array<{
    id: string;
    warehouseId: string;
    name: string;
    crop: string;
    quantityKg: number;
    capacityKg: number;
    temperatureC: number;
    humidityPct: number;
    storageDurationDays: number;
  }> = [
    { id: 'CMP-01', warehouseId: 'WH-HYD-01', name: 'Compartment A', crop: 'Tomato', quantityKg: 1200, capacityKg: 2000, temperatureC: 13.0, humidityPct: 87, storageDurationDays: 2 },
    { id: 'CMP-02', warehouseId: 'WH-HYD-01', name: 'Compartment B', crop: 'Spinach', quantityKg: 400, capacityKg: 600, temperatureC: 4.2, humidityPct: 91, storageDurationDays: 3 },
    { id: 'CMP-03', warehouseId: 'WH-HYD-01', name: 'Compartment C', crop: 'Potato', quantityKg: 2000, capacityKg: 3000, temperatureC: 10.0, humidityPct: 90, storageDurationDays: 8 },
    { id: 'CMP-04', warehouseId: 'WH-HYD-02', name: 'Bay 1 — Leafy', crop: 'Carrot', quantityKg: 820, capacityKg: 1100, temperatureC: 1.5, humidityPct: 96, storageDurationDays: 5 },
    { id: 'CMP-05', warehouseId: 'WH-HYD-02', name: 'Bay 2 — Brassicas', crop: 'Cabbage', quantityKg: 940, capacityKg: 1000, temperatureC: 1.8, humidityPct: 95, storageDurationDays: 4 },
    { id: 'CMP-06', warehouseId: 'WH-HYD-02', name: 'Bay 3 — Berry & Grape', crop: 'Grapes', quantityKg: 640, capacityKg: 900, temperatureC: 1.2, humidityPct: 92, storageDurationDays: 3 },
    { id: 'CMP-07', warehouseId: 'WH-HYD-03', name: 'Room Alpha', crop: 'Mango', quantityKg: 980, capacityKg: 1400, temperatureC: 12.1, humidityPct: 88, storageDurationDays: 4 },
    { id: 'CMP-08', warehouseId: 'WH-HYD-03', name: 'Room Beta', crop: 'Banana', quantityKg: 760, capacityKg: 1000, temperatureC: 17.8, humidityPct: 82, storageDurationDays: 5 },
    { id: 'CMP-09', warehouseId: 'WH-HYD-03', name: 'Room Gamma', crop: 'Pomegranate', quantityKg: 1150, capacityKg: 1800, temperatureC: 6.0, humidityPct: 92, storageDurationDays: 6 },
    { id: 'CMP-10', warehouseId: 'WH-SGR-04', name: 'Vault 1 — Dry Root', crop: 'Onion', quantityKg: 1850, capacityKg: 2500, temperatureC: 2.5, humidityPct: 68, storageDurationDays: 12 },
    { id: 'CMP-11', warehouseId: 'WH-SGR-04', name: 'Vault 2 — Pods', crop: 'Capsicum', quantityKg: 620, capacityKg: 900, temperatureC: 8.6, humidityPct: 91, storageDurationDays: 3 },
    { id: 'CMP-12', warehouseId: 'WH-SGR-04', name: 'Vault 3 — Gourds', crop: 'Brinjal', quantityKg: 540, capacityKg: 800, temperatureC: 11.2, humidityPct: 91, storageDurationDays: 2 },
    { id: 'CMP-13', warehouseId: 'WH-NLG-05', name: 'Chiller 1', crop: 'Green chilli', quantityKg: 490, capacityKg: 800, temperatureC: 9.8, humidityPct: 89, storageDurationDays: 2 },
    { id: 'CMP-14', warehouseId: 'WH-NLG-05', name: 'Chiller 2', crop: 'Mosambi', quantityKg: 1020, capacityKg: 1500, temperatureC: 6.4, humidityPct: 87, storageDurationDays: 7 },
    { id: 'CMP-15', warehouseId: 'WH-NLG-05', name: 'Chiller 3', crop: 'Watermelon', quantityKg: 1320, capacityKg: 1800, temperatureC: 12.2, humidityPct: 86, storageDurationDays: 4 },
  ];

  const storageCompartments: StorageCompartment[] = rawCompartments.map((c) => {
    const wh = warehouses.find((w) => w.id === c.warehouseId)!;
    const profile = profileMap.get(c.crop)!;
    const occupancy = (c.quantityKg / c.capacityKg) * 100;
    const evaluation = evaluateStorageCondition(c.temperatureC, c.humidityPct, occupancy, profile);
    return {
      ...c,
      warehouseName: wh.name,
      condition: evaluation.condition,
      conditionReasons: evaluation.reasons,
      lastReadingAt: isoDaysFromNow(0, 8),
    };
  });

  const storageReadings: StorageReading[] = [];
  for (const cmp of storageCompartments) {
    const profile = profileMap.get(cmp.crop)!;
    const occupancy = (cmp.quantityKg / cmp.capacityKg) * 100;
    for (let h = -5; h <= 0; h++) {
      const tempDrift = h === 0 ? 0 : Number(((Math.sin(h + cmp.id.length) * 0.8)).toFixed(1));
      const humDrift = h === 0 ? 0 : Math.round(Math.cos(h + cmp.id.length) * 2);
      const t = Number((cmp.temperatureC + tempDrift).toFixed(1));
      const rh = Math.min(99, Math.max(55, cmp.humidityPct + humDrift));
      const ev = evaluateStorageCondition(t, rh, occupancy, profile);
      storageReadings.push({
        id: `RD-${cmp.id}-${Math.abs(h)}`,
        compartmentId: cmp.id,
        timestamp: isoDaysFromNow(0, 9 + h),
        temperatureC: t,
        humidityPct: rh,
        condition: ev.condition,
      });
    }
  }

  const storageAlerts: StorageAlert[] = [];
  for (const cmp of storageCompartments) {
    if (cmp.condition === 'warning' || cmp.condition === 'critical' || cmp.condition === 'moderate') {
      storageAlerts.push({
        id: `ALT-${cmp.id}`,
        compartmentId: cmp.id,
        compartmentName: cmp.name,
        warehouseName: cmp.warehouseName,
        crop: cmp.crop,
        severity: cmp.condition === 'moderate' ? 'moderate' : cmp.condition,
        title:
          cmp.condition === 'critical'
            ? `Critical condition in ${cmp.name}`
            : cmp.condition === 'warning'
            ? `Range deviation in ${cmp.name}`
            : `Approaching threshold in ${cmp.name}`,
        message: cmp.conditionReasons.join('; '),
        createdAt: isoDaysFromNow(0, 7),
        acknowledged: false,
      });
    }
  }

  const vehicles: Vehicle[] = [
    { id: 'VEH-01', registrationNumber: 'TS09-AB-1234', driverName: 'Mohan Rao', driverPhone: '+91 90001 44501', type: 'Refrigerated Van', capacityKg: 1200, status: 'In Transit' },
    { id: 'VEH-02', registrationNumber: 'TS08-CD-5678', driverName: 'Ravi Kumar', driverPhone: '+91 90001 44502', type: 'Mini Reefer', capacityKg: 900, status: 'Assigned' },
    { id: 'VEH-03', registrationNumber: 'TS07-EF-9012', driverName: 'Shankar Goud', driverPhone: '+91 90001 44503', type: 'Insulated Truck', capacityKg: 2500, status: 'In Transit' },
    { id: 'VEH-04', registrationNumber: 'TS10-GH-3456', driverName: 'Imran Khan', driverPhone: '+91 90001 44504', type: 'Refrigerated Van', capacityKg: 1400, status: 'In Transit' },
    { id: 'VEH-05', registrationNumber: 'TS12-JK-7890', driverName: 'Yellaiah M', driverPhone: '+91 90001 44505', type: 'Crate Pickup', capacityKg: 800, status: 'In Transit' },
    { id: 'VEH-06', registrationNumber: 'TS09-LM-2345', driverName: 'Srinivas B', driverPhone: '+91 90001 44506', type: 'Refrigerated Van', capacityKg: 1500, status: 'In Transit' },
    { id: 'VEH-07', registrationNumber: 'TS08-NP-6789', driverName: 'Kishore V', driverPhone: '+91 90001 44507', type: 'Insulated Truck', capacityKg: 2200, status: 'Available' },
    { id: 'VEH-08', registrationNumber: 'AP02-QR-1122', driverName: 'Naresh T', driverPhone: '+91 90001 44508', type: 'Refrigerated Van', capacityKg: 1800, status: 'In Transit' },
    { id: 'VEH-09', registrationNumber: 'TS15-ST-3344', driverName: 'Prabhakar K', driverPhone: '+91 90001 44509', type: 'Mini Reefer', capacityKg: 1000, status: 'Available' },
    { id: 'VEH-10', registrationNumber: 'TS09-UV-5566', driverName: 'Ashok Reddy', driverPhone: '+91 90001 44510', type: 'Crate Pickup', capacityKg: 750, status: 'Available' },
    { id: 'VEH-11', registrationNumber: 'TS07-WX-7788', driverName: 'Gopal Das', driverPhone: '+91 90001 44511', type: 'Insulated Truck', capacityKg: 2000, status: 'Available' },
    { id: 'VEH-12', registrationNumber: 'TS11-YZ-9900', driverName: 'Vinay S', driverPhone: '+91 90001 44512', type: 'Refrigerated Van', capacityKg: 1300, status: 'Maintenance' },
  ];

  // Build 30 realistic produce batches covering all 26 varieties + extra core staples
  const batchSpecs: Array<{
    crop: string;
    farmerIdx: number;
    qty: number;
    reserved: number;
    damaged: number;
    harvestOffset: number;
    arrivalOffset: number;
    expiryOffset: number;
    grade: 'Grade A' | 'Grade B' | 'Grade C';
    maturity: 'Under-ripe' | 'Optimal' | 'Ripe' | 'Overripe';
    whId: string;
    cmpId: string;
    status?: ProduceBatch['status'];
  }> = [
    { crop: 'Tomato', farmerIdx: 0, qty: 500, reserved: 85, damaged: 15, harvestOffset: -3, arrivalOffset: -2, expiryOffset: 2, grade: 'Grade A', maturity: 'Ripe', whId: 'WH-HYD-01', cmpId: 'CMP-01', status: 'Expiring Soon' },
    { crop: 'Tomato', farmerIdx: 8, qty: 700, reserved: 40, damaged: 10, harvestOffset: -1, arrivalOffset: 0, expiryOffset: 9, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-01', cmpId: 'CMP-01', status: 'Fresh' },
    { crop: 'Spinach', farmerIdx: 3, qty: 400, reserved: 55, damaged: 20, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 2, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-01', cmpId: 'CMP-02', status: 'Expiring Soon' },
    { crop: 'Potato', farmerIdx: 4, qty: 1200, reserved: 90, damaged: 15, harvestOffset: -6, arrivalOffset: -5, expiryOffset: 30, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-01', cmpId: 'CMP-03' },
    { crop: 'Potato', farmerIdx: 17, qty: 800, reserved: 20, damaged: 5, harvestOffset: -3, arrivalOffset: -2, expiryOffset: 36, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-01', cmpId: 'CMP-03' },
    { crop: 'Onion', farmerIdx: 6, qty: 1100, reserved: 70, damaged: 10, harvestOffset: -7, arrivalOffset: -6, expiryOffset: 38, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-SGR-04', cmpId: 'CMP-10' },
    { crop: 'Onion', farmerIdx: 9, qty: 750, reserved: 30, damaged: 12, harvestOffset: -4, arrivalOffset: -3, expiryOffset: 41, grade: 'Grade B', maturity: 'Optimal', whId: 'WH-SGR-04', cmpId: 'CMP-10' },
    { crop: 'Brinjal', farmerIdx: 2, qty: 320, reserved: 28, damaged: 8, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 5, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-SGR-04', cmpId: 'CMP-12' },
    { crop: 'Green chilli', farmerIdx: 1, qty: 300, reserved: 20, damaged: 6, harvestOffset: -1, arrivalOffset: 0, expiryOffset: 7, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-NLG-05', cmpId: 'CMP-13', status: 'Fresh' },
    { crop: 'Green chilli', farmerIdx: 0, qty: 190, reserved: 15, damaged: 5, harvestOffset: -3, arrivalOffset: -2, expiryOffset: 4, grade: 'Grade B', maturity: 'Ripe', whId: 'WH-NLG-05', cmpId: 'CMP-13' },
    { crop: 'Carrot', farmerIdx: 4, qty: 820, reserved: 45, damaged: 10, harvestOffset: -4, arrivalOffset: -3, expiryOffset: 22, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-02', cmpId: 'CMP-04' },
    { crop: 'Cabbage', farmerIdx: 5, qty: 940, reserved: 35, damaged: 12, harvestOffset: -4, arrivalOffset: -3, expiryOffset: 19, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-02', cmpId: 'CMP-05' },
    { crop: 'Cauliflower', farmerIdx: 21, qty: 460, reserved: 25, damaged: 9, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 11, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-02', cmpId: 'CMP-05' },
    { crop: 'Beans', farmerIdx: 10, qty: 310, reserved: 22, damaged: 7, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 4, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-02', cmpId: 'CMP-04' },
    { crop: "Lady's finger", farmerIdx: 2, qty: 260, reserved: 18, damaged: 6, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 3, grade: 'Grade A', maturity: 'Ripe', whId: 'WH-SGR-04', cmpId: 'CMP-12', status: 'Expiring Soon' },
    { crop: 'Bottle gourd', farmerIdx: 11, qty: 380, reserved: 16, damaged: 4, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 8, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-SGR-04', cmpId: 'CMP-12' },
    { crop: 'Bitter gourd', farmerIdx: 11, qty: 240, reserved: 14, damaged: 5, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 6, grade: 'Grade B', maturity: 'Optimal', whId: 'WH-SGR-04', cmpId: 'CMP-12' },
    { crop: 'Capsicum', farmerIdx: 16, qty: 620, reserved: 32, damaged: 8, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 10, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-SGR-04', cmpId: 'CMP-11' },
    { crop: 'Cucumber', farmerIdx: 3, qty: 410, reserved: 28, damaged: 9, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 6, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-01', cmpId: 'CMP-02' },
    { crop: 'Apple', farmerIdx: 19, qty: 540, reserved: 38, damaged: 6, harvestOffset: -5, arrivalOffset: -4, expiryOffset: 36, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-02', cmpId: 'CMP-06' },
    { crop: 'Banana', farmerIdx: 24, qty: 760, reserved: 42, damaged: 28, harvestOffset: -4, arrivalOffset: -3, expiryOffset: 1, grade: 'Grade B', maturity: 'Overripe', whId: 'WH-HYD-03', cmpId: 'CMP-08', status: 'Expiring Soon' },
    { crop: 'Mango', farmerIdx: 7, qty: 580, reserved: 36, damaged: 12, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 9, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-03', cmpId: 'CMP-07', status: 'Fresh' },
    { crop: 'Mango', farmerIdx: 22, qty: 400, reserved: 22, damaged: 10, harvestOffset: -4, arrivalOffset: -3, expiryOffset: 4, grade: 'Grade A', maturity: 'Ripe', whId: 'WH-HYD-03', cmpId: 'CMP-07' },
    { crop: 'Orange', farmerIdx: 18, qty: 510, reserved: 24, damaged: 7, harvestOffset: -4, arrivalOffset: -3, expiryOffset: 24, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-NLG-05', cmpId: 'CMP-14' },
    { crop: 'Papaya', farmerIdx: 13, qty: 340, reserved: 19, damaged: 9, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 6, grade: 'Grade A', maturity: 'Ripe', whId: 'WH-HYD-03', cmpId: 'CMP-07' },
    { crop: 'Watermelon', farmerIdx: 14, qty: 1320, reserved: 44, damaged: 18, harvestOffset: -3, arrivalOffset: -2, expiryOffset: 13, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-NLG-05', cmpId: 'CMP-15' },
    { crop: 'Grapes', farmerIdx: 10, qty: 640, reserved: 28, damaged: 14, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 15, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-02', cmpId: 'CMP-06' },
    { crop: 'Pomegranate', farmerIdx: 7, qty: 1150, reserved: 34, damaged: 11, harvestOffset: -5, arrivalOffset: -4, expiryOffset: 27, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-03', cmpId: 'CMP-09' },
    { crop: 'Guava', farmerIdx: 22, qty: 290, reserved: 16, damaged: 8, harvestOffset: -2, arrivalOffset: -1, expiryOffset: 5, grade: 'Grade A', maturity: 'Ripe', whId: 'WH-HYD-03', cmpId: 'CMP-09' },
    { crop: 'Pineapple', farmerIdx: 18, qty: 420, reserved: 18, damaged: 6, harvestOffset: -3, arrivalOffset: -2, expiryOffset: 9, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-HYD-03', cmpId: 'CMP-09' },
    { crop: 'Mosambi', farmerIdx: 1, qty: 1020, reserved: 32, damaged: 9, harvestOffset: -5, arrivalOffset: -4, expiryOffset: 19, grade: 'Grade A', maturity: 'Optimal', whId: 'WH-NLG-05', cmpId: 'CMP-14' },
  ];

  const seqByCrop = new Map<string, number>();
  const produceBatches: ProduceBatch[] = batchSpecs.map((s) => {
    const f = farmers[s.farmerIdx];
    const wh = warehouses.find((w) => w.id === s.whId)!;
    const cmp = storageCompartments.find((c) => c.id === s.cmpId)!;
    const nextSeq = (seqByCrop.get(s.crop) ?? 0) + 1;
    seqByCrop.set(s.crop, nextSeq);
    const id = generateBatchId(s.crop, 2026, nextSeq);
    const profile = profileMap.get(s.crop)!;
    const avail = Math.max(0, s.qty - s.reserved - s.damaged);

    return {
      id,
      crop: s.crop,
      category: profile.category,
      farmerId: f.id,
      farmerName: f.name,
      village: f.village,
      district: f.district,
      collectionCentre: `${f.village} Collection Centre`,
      quantityReceivedKg: s.qty,
      quantityAvailableKg: avail,
      quantityReservedKg: s.reserved,
      quantityDamagedKg: s.damaged,
      qualityGrade: s.grade,
      maturityStage: s.maturity,
      harvestDate: ymdDaysFromNow(s.harvestOffset),
      arrivalDate: ymdDaysFromNow(s.arrivalOffset),
      expiryDate: ymdDaysFromNow(s.expiryOffset),
      warehouseId: wh.id,
      compartmentId: cmp.id,
      status: s.status ?? 'Available',
      journey: [
        {
          stage: 'Harvested at Farm',
          timestamp: isoDaysFromNow(s.harvestOffset, 6),
          location: `${f.village}, ${f.district}`,
          details: `${f.name} harvested ${s.qty} kg (${s.grade}) at early morning ambient cool.`,
          recordType: 'demonstration',
        },
        {
          stage: 'Quality Graded at Collection Centre',
          timestamp: isoDaysFromNow(s.harvestOffset, 10),
          location: `${f.village} Collection Centre`,
          details: `Crated and screened; maturity recorded as ${s.maturity}.`,
          recordType: 'demonstration',
        },
        {
          stage: 'Refrigerated Transport',
          timestamp: isoDaysFromNow(s.arrivalOffset, 7),
          location: `${f.village} → ${wh.city}`,
          details: `Simulated cold-chain transfer targeting ${profile.idealTempC}°C.`,
          recordType: 'demonstration',
        },
        {
          stage: 'Stored in Cold Facility',
          timestamp: isoDaysFromNow(s.arrivalOffset, 11),
          location: `${wh.name} · ${cmp.name}`,
          details: `Current chamber reading: ${cmp.temperatureC}°C, ${cmp.humidityPct}% RH (recommended ${profile.minTempC}–${profile.maxTempC}°C).`,
          recordType: 'demonstration',
        },
        {
          stage: 'Estimated Shelf-Life Projection',
          timestamp: isoDaysFromNow(0, 9),
          location: 'Post-Harvest Engine',
          details: `Estimated ~${Math.max(1, daysUntil(ymdDaysFromNow(s.expiryOffset), new Date('2026-12-18T00:00:00Z')))} days remaining under FEFO dispatch.`,
          recordType: 'estimated',
        },
      ],
    };
  });

  // 15 Farmer Requests (exact prompt examples at top!)
  const farmerRequests: FarmerRequest[] = [
    { id: 'REQ-2026-001', farmerId: 'FRM-001', farmerName: 'Ramesh Kumar', village: 'Chevella', district: 'Rangareddy', phone: '+91 98480 11201', crop: 'Tomato', expectedQuantityKg: 500, harvestReadinessDate: ymdDaysFromNow(0), harvestTime: '06:00 AM', qualityInfo: 'Firm vine-ripe hybrid tomatoes, minimal surface blemishes', gradeEstimate: 'Grade A', status: 'Pending', createdAt: isoDaysFromNow(0, 5) },
    { id: 'REQ-2026-002', farmerId: 'FRM-002', farmerName: 'Srinivas Reddy', village: 'Nalgonda', district: 'Nalgonda', phone: '+91 98480 11202', crop: 'Green chilli', expectedQuantityKg: 300, harvestReadinessDate: ymdDaysFromNow(1), harvestTime: '05:30 AM', qualityInfo: 'Teja variety, glossy deep green pods with intact stems', gradeEstimate: 'Grade A', status: 'Pending', createdAt: isoDaysFromNow(0, 6) },
    { id: 'REQ-2026-003', farmerId: 'FRM-003', farmerName: 'Lakshmi Devi', village: 'Siddipet', district: 'Siddipet', phone: '+91 98480 11203', crop: 'Brinjal', expectedQuantityKg: 250, harvestReadinessDate: ymdDaysFromNow(0), harvestTime: '07:00 AM', qualityInfo: 'Tender purple round brinjal, freshly crate-packed', gradeEstimate: 'Grade A', status: 'Pending', createdAt: isoDaysFromNow(0, 7) },
    { id: 'REQ-2026-004', farmerId: 'FRM-004', farmerName: 'Venkatesh Rao', village: 'Shankarpally', district: 'Rangareddy', phone: '+91 98480 11204', crop: 'Spinach', expectedQuantityKg: 180, harvestReadinessDate: ymdDaysFromNow(0), harvestTime: '05:00 AM', qualityInfo: 'Organic-method baby spinach bundles, misted', gradeEstimate: 'Grade A', status: 'Accepted', createdAt: isoDaysFromNow(-1, 14) },
    { id: 'REQ-2026-005', farmerId: 'FRM-005', farmerName: 'Anitha Kumari', village: 'Vikarabad', district: 'Vikarabad', phone: '+91 98480 11205', crop: 'Carrot', expectedQuantityKg: 420, harvestReadinessDate: ymdDaysFromNow(0), harvestTime: '06:30 AM', qualityInfo: 'Washed red-orange carrots with trimmed greens', gradeEstimate: 'Grade A', status: 'Scheduled', createdAt: isoDaysFromNow(-1, 11), collectionRefId: 'COL-2026-011', assignedVehicleId: 'VEH-02', collectionDate: ymdDaysFromNow(0), collectionOperator: 'Ravi Kumar' },
    { id: 'REQ-2026-006', farmerId: 'FRM-006', farmerName: 'Prakash Goud', village: 'Sangareddy', district: 'Sangareddy', phone: '+91 98480 11206', crop: 'Cabbage', expectedQuantityKg: 600, harvestReadinessDate: ymdDaysFromNow(1), harvestTime: '07:00 AM', qualityInfo: 'Dense compact heads averaging 800 g each', gradeEstimate: 'Grade A', status: 'Pending', createdAt: isoDaysFromNow(0, 8) },
    { id: 'REQ-2026-007', farmerId: 'FRM-007', farmerName: 'Mahesh Naidu', village: 'Zaheerabad', district: 'Sangareddy', phone: '+91 98480 11207', crop: 'Onion', expectedQuantityKg: 900, harvestReadinessDate: ymdDaysFromNow(-1), harvestTime: '08:00 AM', qualityInfo: 'Shade-cured dry outer skins ready for vault storage', gradeEstimate: 'Grade A', status: 'Collected', createdAt: isoDaysFromNow(-3, 9), collectionRefId: 'COL-2026-009', assignedVehicleId: 'VEH-03', collectionDate: ymdDaysFromNow(-1), collectionOperator: 'Shankar Goud' },
    { id: 'REQ-2026-008', farmerId: 'FRM-008', farmerName: 'Padma Rani', village: 'Nizamabad', district: 'Nizamabad', phone: '+91 98480 11208', crop: 'Mango', expectedQuantityKg: 450, harvestReadinessDate: ymdDaysFromNow(2), harvestTime: '06:00 AM', qualityInfo: 'Mature Banganapalli/Alphonso grade orchard lot', gradeEstimate: 'Grade A', status: 'Pending', createdAt: isoDaysFromNow(0, 7) },
    { id: 'REQ-2026-009', farmerId: 'FRM-009', farmerName: 'Kiran Reddy', village: 'Madanapalle', district: 'Annamayya', phone: '+91 98480 11209', crop: 'Capsicum', expectedQuantityKg: 350, harvestReadinessDate: ymdDaysFromNow(0), harvestTime: '05:45 AM', qualityInfo: 'Polyhouse thick-wall green bell peppers', gradeEstimate: 'Grade A', status: 'Scheduled', createdAt: isoDaysFromNow(-1, 15), collectionRefId: 'COL-2026-012', assignedVehicleId: 'VEH-08', collectionDate: ymdDaysFromNow(0), collectionOperator: 'Naresh T' },
    { id: 'REQ-2026-010', farmerId: 'FRM-010', farmerName: 'Sunitha Verma', village: 'Kurnool', district: 'Kurnool', phone: '+91 98480 11210', crop: 'Banana', expectedQuantityKg: 520, harvestReadinessDate: ymdDaysFromNow(-2), harvestTime: '06:30 AM', qualityInfo: 'Green mature bunches paced for ripening room', gradeEstimate: 'Grade B', status: 'Collected', createdAt: isoDaysFromNow(-4, 10), collectionRefId: 'COL-2026-007', assignedVehicleId: 'VEH-04', collectionDate: ymdDaysFromNow(-2), collectionOperator: 'Imran Khan' },
    { id: 'REQ-2026-011', farmerId: 'FRM-011', farmerName: 'Narasimha Murthy', village: 'Bengaluru Rural', district: 'Bengaluru', phone: '+91 98480 11211', crop: 'Beans', expectedQuantityKg: 220, harvestReadinessDate: ymdDaysFromNow(1), harvestTime: '06:00 AM', qualityInfo: 'Tender stringless French beans, uniform snap', gradeEstimate: 'Grade A', status: 'Accepted', createdAt: isoDaysFromNow(-1, 16) },
    { id: 'REQ-2026-012', farmerId: 'FRM-012', farmerName: 'Kavitha Reddy', village: 'Chevella', district: 'Rangareddy', phone: '+91 98480 11212', crop: 'Bottle gourd', expectedQuantityKg: 280, harvestReadinessDate: ymdDaysFromNow(0), harvestTime: '07:15 AM', qualityInfo: 'Soft pale-green gourds sorted by weight', gradeEstimate: 'Grade A', status: 'Pending', createdAt: isoDaysFromNow(0, 6) },
    { id: 'REQ-2026-013', farmerId: 'FRM-013', farmerName: 'Harish Yadav', village: 'Shankarpally', district: 'Rangareddy', phone: '+91 98480 11213', crop: 'Cucumber', expectedQuantityKg: 310, harvestReadinessDate: ymdDaysFromNow(-1), harvestTime: '06:00 AM', qualityInfo: 'Crisp seedless polyhouse cucumbers', gradeEstimate: 'Grade A', status: 'Collected', createdAt: isoDaysFromNow(-2, 13), collectionRefId: 'COL-2026-008', assignedVehicleId: 'VEH-05', collectionDate: ymdDaysFromNow(-1), collectionOperator: 'Yellaiah M' },
    { id: 'REQ-2026-014', farmerId: 'FRM-014', farmerName: 'Swathi Patel', village: 'Vikarabad', district: 'Vikarabad', phone: '+91 98480 11214', crop: 'Guava', expectedQuantityKg: 200, harvestReadinessDate: ymdDaysFromNow(2), harvestTime: '07:30 AM', qualityInfo: 'Fragrant white-flesh orchard guavas', gradeEstimate: 'Grade A', status: 'Pending', createdAt: isoDaysFromNow(0, 8) },
    { id: 'REQ-2026-015', farmerId: 'FRM-015', farmerName: 'Rajeshwari Devi', village: 'Nalgonda', district: 'Nalgonda', phone: '+91 98480 11215', crop: 'Watermelon', expectedQuantityKg: 750, harvestReadinessDate: ymdDaysFromNow(-2), harvestTime: '08:00 AM', qualityInfo: 'Mixed maturity, some hairline rind cracks noted', gradeEstimate: 'Grade C', status: 'Rejected', rejectionReason: 'Rind bruising exceeded acceptable cold-storage transit threshold during field check.', createdAt: isoDaysFromNow(-2, 12) },
  ];

  const harvestRecords: HarvestRecord[] = [
    { id: 'HRV-001', requestId: 'REQ-2026-004', collectionRefId: 'COL-2026-010', farmerId: 'FRM-004', farmerName: 'Venkatesh Rao', village: 'Shankarpally', district: 'Rangareddy', crop: 'Spinach', acceptedQuantityKg: 180, collectedQuantityKg: 0, harvestDate: ymdDaysFromNow(0), scheduledDate: ymdDaysFromNow(0), status: 'Scheduled', updatedAt: isoDaysFromNow(-1, 16) },
    { id: 'HRV-002', requestId: 'REQ-2026-005', collectionRefId: 'COL-2026-011', farmerId: 'FRM-005', farmerName: 'Anitha Kumari', village: 'Vikarabad', district: 'Vikarabad', crop: 'Carrot', acceptedQuantityKg: 420, collectedQuantityKg: 0, harvestDate: ymdDaysFromNow(0), scheduledDate: ymdDaysFromNow(0), vehicleId: 'VEH-02', operatorName: 'Ravi Kumar', status: 'Vehicle Assigned', updatedAt: isoDaysFromNow(0, 6) },
    { id: 'HRV-003', requestId: 'REQ-2026-009', collectionRefId: 'COL-2026-012', farmerId: 'FRM-009', farmerName: 'Kiran Reddy', village: 'Madanapalle', district: 'Annamayya', crop: 'Capsicum', acceptedQuantityKg: 350, collectedQuantityKg: 0, harvestDate: ymdDaysFromNow(0), scheduledDate: ymdDaysFromNow(0), vehicleId: 'VEH-08', operatorName: 'Naresh T', status: 'Collection Started', updatedAt: isoDaysFromNow(0, 7) },
    { id: 'HRV-004', requestId: 'REQ-2026-011', collectionRefId: 'COL-2026-013', farmerId: 'FRM-011', farmerName: 'Narasimha Murthy', village: 'Bengaluru Rural', district: 'Bengaluru', crop: 'Beans', acceptedQuantityKg: 220, collectedQuantityKg: 0, harvestDate: ymdDaysFromNow(1), scheduledDate: ymdDaysFromNow(1), status: 'Scheduled', updatedAt: isoDaysFromNow(-1, 17) },
    { id: 'HRV-005', requestId: 'REQ-2026-007', collectionRefId: 'COL-2026-009', farmerId: 'FRM-007', farmerName: 'Mahesh Naidu', village: 'Zaheerabad', district: 'Sangareddy', crop: 'Onion', acceptedQuantityKg: 900, collectedQuantityKg: 900, harvestDate: ymdDaysFromNow(-1), scheduledDate: ymdDaysFromNow(-1), vehicleId: 'VEH-03', operatorName: 'Shankar Goud', status: 'Received at Collection Centre', batchId: produceBatches.find((b) => b.crop === 'Onion')?.id, updatedAt: isoDaysFromNow(-1, 14) },
    { id: 'HRV-006', requestId: 'REQ-2026-010', collectionRefId: 'COL-2026-007', farmerId: 'FRM-010', farmerName: 'Sunitha Verma', village: 'Kurnool', district: 'Kurnool', crop: 'Banana', acceptedQuantityKg: 520, collectedQuantityKg: 520, harvestDate: ymdDaysFromNow(-2), scheduledDate: ymdDaysFromNow(-2), vehicleId: 'VEH-04', operatorName: 'Imran Khan', status: 'Collected', batchId: produceBatches.find((b) => b.crop === 'Banana')?.id, updatedAt: isoDaysFromNow(-2, 13) },
    { id: 'HRV-007', requestId: 'REQ-2026-013', collectionRefId: 'COL-2026-008', farmerId: 'FRM-013', farmerName: 'Harish Yadav', village: 'Shankarpally', district: 'Rangareddy', crop: 'Cucumber', acceptedQuantityKg: 310, collectedQuantityKg: 310, harvestDate: ymdDaysFromNow(-1), scheduledDate: ymdDaysFromNow(-1), vehicleId: 'VEH-05', operatorName: 'Yellaiah M', status: 'Received at Collection Centre', batchId: produceBatches.find((b) => b.crop === 'Cucumber')?.id, updatedAt: isoDaysFromNow(-1, 11) },
  ];

  const transportAssignments: TransportAssignment[] = [
    {
      id: 'TRN-001',
      vehicleId: 'VEH-01',
      vehicleNumber: 'TS09-AB-1234',
      driverName: 'Mohan Rao',
      driverPhone: '+91 90001 44501',
      batchId: produceBatches[0].id,
      crop: 'Tomato',
      quantityKg: 500,
      origin: 'Chevella',
      originLat: 17.3065,
      originLng: 78.1361,
      destination: 'Hyderabad Wholesale Market',
      destLat: 17.3850,
      destLng: 78.4867,
      currentLat: 17.3490,
      currentLng: 78.3290,
      progressPct: 58,
      distanceKm: 46,
      distanceRemainingKm: 19,
      departureTime: '06:00 AM',
      eta: '09:30 AM',
      estimatedDuration: '1 hr 45 min',
      tempC: 13.4,
      status: 'In Transit',
      events: [
        { timestamp: '06:00 AM', location: 'Chevella Collection Point', note: 'Loaded 25 ventilated tomato crates (500 kg).', tempC: 14.1 },
        { timestamp: '07:10 AM', location: 'Moinabad Highway', note: 'Reefer stabilized at target temperature.', tempC: 13.5 },
        { timestamp: '08:15 AM', location: 'Appa Junction Corridor', note: 'Simulated telemetry checkpoint — on schedule.', tempC: 13.4 },
      ],
    },
    {
      id: 'TRN-002',
      vehicleId: 'VEH-02',
      vehicleNumber: 'TS08-CD-5678',
      driverName: 'Ravi Kumar',
      driverPhone: '+91 90001 44502',
      batchId: produceBatches[8].id,
      crop: 'Green chilli',
      quantityKg: 300,
      origin: 'Nalgonda',
      originLat: 17.0575,
      originLng: 79.2684,
      destination: 'Hyderabad Distribution Centre',
      destLat: 17.3850,
      destLng: 78.4867,
      currentLat: 17.0575,
      currentLng: 79.2684,
      progressPct: 8,
      distanceKm: 98,
      distanceRemainingKm: 90,
      departureTime: '08:45 AM',
      eta: '12:15 PM',
      estimatedDuration: '3 hr 30 min',
      tempC: 9.2,
      status: 'Loading',
      events: [
        { timestamp: '08:30 AM', location: 'Nalgonda Pre-Cooling Centre', note: 'Pre-trip compartment cooling complete.' },
        { timestamp: '08:45 AM', location: 'Nalgonda Loading Bay 2', note: 'Crate weighing and quality seal check in progress.', tempC: 9.2 },
      ],
    },
    {
      id: 'TRN-003',
      vehicleId: 'VEH-03',
      vehicleNumber: 'TS07-EF-9012',
      driverName: 'Shankar Goud',
      driverPhone: '+91 90001 44503',
      batchId: produceBatches[5].id,
      crop: 'Onion',
      quantityKg: 900,
      origin: 'Zaheerabad',
      originLat: 17.6815,
      originLng: 77.6075,
      destination: 'Sangareddy Rural Packhouse',
      destLat: 17.6140,
      destLng: 78.0818,
      currentLat: 17.6420,
      currentLng: 77.8910,
      progressPct: 62,
      distanceKm: 56,
      distanceRemainingKm: 21,
      departureTime: '05:30 AM',
      eta: '09:10 AM',
      estimatedDuration: '1 hr 50 min',
      tempC: 4.1,
      status: 'On Time',
      events: [
        { timestamp: '05:30 AM', location: 'Zaheerabad Hub', note: 'Mesh bags stacked for high airflow.', tempC: 4.8 },
        { timestamp: '07:20 AM', location: 'Sadasivpet NH-65', note: 'Proceeding smoothly, dry airflow nominal.', tempC: 4.1 },
      ],
    },
    {
      id: 'TRN-004',
      vehicleId: 'VEH-04',
      vehicleNumber: 'TS10-GH-3456',
      driverName: 'Imran Khan',
      driverPhone: '+91 90001 44504',
      batchId: produceBatches[20].id,
      crop: 'Banana',
      quantityKg: 520,
      origin: 'Kurnool',
      originLat: 15.8281,
      originLng: 78.0373,
      destination: 'Gudimalkapur Produce Vault',
      destLat: 17.3728,
      destLng: 78.4310,
      currentLat: 16.9220,
      currentLng: 78.2510,
      progressPct: 71,
      distanceKm: 212,
      distanceRemainingKm: 61,
      departureTime: '03:00 AM',
      eta: '10:05 AM',
      estimatedDuration: '4 hr 50 min',
      tempC: 16.9,
      status: 'Minor Delay',
      delayReason: 'Highway toll congestion near Jadcherla (+25 min simulated delay).',
      events: [
        { timestamp: '03:00 AM', location: 'Kurnool Farm Gate', note: 'Padded banana crates secured.', tempC: 14.5 },
        { timestamp: '06:40 AM', location: 'Jadcherla Toll Plaza', note: 'Traffic slowdown detected; temp slightly elevated.', tempC: 16.9 },
      ],
    },
    {
      id: 'TRN-005',
      vehicleId: 'VEH-05',
      vehicleNumber: 'TS12-JK-7890',
      driverName: 'Yellaiah M',
      driverPhone: '+91 90001 44505',
      batchId: produceBatches[2].id,
      crop: 'Spinach',
      quantityKg: 180,
      origin: 'Shankarpally',
      originLat: 17.4562,
      originLng: 78.1322,
      destination: 'Hyderabad Central Storage Facility',
      destLat: 17.3850,
      destLng: 78.4867,
      currentLat: 17.4340,
      currentLng: 78.2780,
      progressPct: 44,
      distanceKm: 42,
      distanceRemainingKm: 23,
      departureTime: '07:00 AM',
      eta: '09:40 AM',
      estimatedDuration: '1 hr 25 min',
      tempC: 6.4,
      status: 'Critical Delay',
      delayReason: 'Compressor drop simulated — temperature rose to 6.4°C (leafy green limit 2°C).',
      events: [
        { timestamp: '07:00 AM', location: 'Shankarpally Farm', note: 'Hydro-cooled spinach crates loaded.', tempC: 2.1 },
        { timestamp: '08:05 AM', location: 'Kollur ORR Exit', note: 'Cooling alert triggered; rerouting to nearest dock.', tempC: 6.4 },
      ],
    },
    {
      id: 'TRN-006',
      vehicleId: 'VEH-06',
      vehicleNumber: 'TS09-LM-2345',
      driverName: 'Srinivas B',
      driverPhone: '+91 90001 44506',
      batchId: produceBatches[10].id,
      crop: 'Carrot',
      quantityKg: 420,
      origin: 'Vikarabad',
      originLat: 17.3383,
      originLng: 77.9048,
      destination: 'Bowenpally Cold Hub',
      destLat: 17.4697,
      destLng: 78.4832,
      currentLat: 17.4697,
      currentLng: 78.4832,
      progressPct: 100,
      distanceKm: 72,
      distanceRemainingKm: 0,
      departureTime: '04:00 AM',
      eta: '07:10 AM',
      estimatedDuration: '2 hr 30 min',
      tempC: 1.8,
      status: 'Completed',
      events: [
        { timestamp: '04:00 AM', location: 'Vikarabad Packhouse', note: 'Departed with chilled carrots.', tempC: 1.5 },
        { timestamp: '07:05 AM', location: 'Bowenpally Cold Hub', note: 'Unloaded cleanly into Bay 1.', tempC: 1.8 },
      ],
    },
    {
      id: 'TRN-007',
      vehicleId: 'VEH-08',
      vehicleNumber: 'AP02-QR-1122',
      driverName: 'Naresh T',
      driverPhone: '+91 90001 44508',
      batchId: produceBatches[17].id,
      crop: 'Capsicum',
      quantityKg: 350,
      origin: 'Siddipet',
      originLat: 18.1018,
      originLng: 78.8520,
      destination: 'Bowenpally Cold Hub',
      destLat: 17.4697,
      destLng: 78.4832,
      currentLat: 17.7520,
      currentLng: 78.6410,
      progressPct: 54,
      distanceKm: 92,
      distanceRemainingKm: 42,
      departureTime: '05:45 AM',
      eta: '09:50 AM',
      estimatedDuration: '2 hr 40 min',
      tempC: 8.3,
      status: 'In Transit',
      events: [
        { timestamp: '05:45 AM', location: 'Siddipet Hub', note: 'Loaded graded bell pepper cartons.', tempC: 8.5 },
        { timestamp: '07:45 AM', location: 'Shamirpet Outer Corridor', note: 'Cold-chain steady.', tempC: 8.3 },
      ],
    },
  ];

  // Seed 25 Customer Orders with real FEFO batch allocations
  const customerSeedNames = [
    { name: 'Priya Deshmukh', email: 'customer@agrisaathi.demo', phone: '+91 98490 22001', address: 'Plot 42, Jubilee Hills Road 36, Hyderabad' },
    { name: 'Aditya Rao', email: 'aditya@example.demo', phone: '+91 98490 22002', address: 'Flat 304, Madhapur Heights, Hyderabad' },
    { name: 'Meghana Reddy', email: 'meghana@example.demo', phone: '+91 98490 22003', address: '12-2-418, Banjara Hills, Hyderabad' },
    { name: 'Rohan Kulkarni', email: 'rohan@example.demo', phone: '+91 98490 22004', address: 'Villa 9, Kondapur Botanical Enclave, Hyderabad' },
    { name: 'Sneha Iyer', email: 'sneha@example.demo', phone: '+91 98490 22005', address: '8-1-202, Gachibowli DLF Lane, Hyderabad' },
    { name: 'Vikram Chawla', email: 'vikram@example.demo', phone: '+91 98490 22006', address: 'Apt 6B, Begumpet Residency, Secunderabad' },
    { name: 'Ananya Verma', email: 'ananya@example.demo', phone: '+91 98490 22007', address: 'H.No 14, Somajiguda Circle, Hyderabad' },
    { name: 'Karan Mehta', email: 'karan@example.demo', phone: '+91 98490 22008', address: '4th Floor, Hitech City Towers, Hyderabad' },
  ];

  const statusesPool: CustomerOrder['status'][] = [
    'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered',
    'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered',
    'Out for Delivery', 'Out for Delivery', 'Out for Delivery',
    'Packed', 'Packed', 'Packed',
    'Processing', 'Processing', 'Processing',
    'Order Confirmed', 'Order Confirmed', 'Order Confirmed',
    'Order Placed', 'Order Placed', 'Order Placed',
  ];

  const customerOrders: CustomerOrder[] = statusesPool.map((status, idx) => {
    const cust = customerSeedNames[idx % customerSeedNames.length];
    const p1 = products[idx % products.length];
    const p2 = products[(idx * 3 + 4) % products.length];
    const qty1 = (idx % 3) + 1;
    const qty2 = ((idx + 1) % 2) + 1;
    const items = [
      { productId: p1.id, productName: p1.name, cropKey: p1.cropKey, unitLabel: p1.unitLabel, unitKgEquivalent: p1.unitKgEquivalent, quantity: qty1, unitPrice: p1.pricePerUnit, lineTotal: p1.pricePerUnit * qty1 },
      { productId: p2.id, productName: p2.name, cropKey: p2.cropKey, unitLabel: p2.unitLabel, unitKgEquivalent: p2.unitKgEquivalent, quantity: qty2, unitPrice: p2.pricePerUnit, lineTotal: p2.pricePerUnit * qty2 },
    ];
    const subtotal = items.reduce((s, it) => s + it.lineTotal, 0);
    const discount = Math.round(subtotal * 0.14);
    const deliveryCharge = subtotal >= 299 ? 0 : 29;
    const totalAmount = subtotal + deliveryCharge;
    const id = `ORD-2026-${String(101 + idx).padStart(3, '0')}`;
    const orderOffset = status === 'Delivered' ? -Math.min(6, (idx % 5) + 1) : 0;

    const allocs = items.flatMap((it) => {
      const fefo = allocateBatchesFEFO(produceBatches, it.cropKey, it.unitKgEquivalent * it.quantity);
      return fefo.allocations.slice(0, 1).map((a) => ({
        orderId: id,
        productId: it.productId,
        crop: it.cropKey,
        batchId: a.batchId,
        farmerName: a.farmerName,
        origin: a.origin,
        allocatedKg: a.allocatedKg,
        allocatedAt: isoDaysFromNow(orderOffset, 9),
      }));
    });

    const timelineSteps: CustomerOrder['status'][] = [
      'Order Placed',
      'Order Confirmed',
      'Processing',
      'Packed',
      'Out for Delivery',
      'Delivered',
    ];
    const reachedIdx = timelineSteps.indexOf(status);
    const timeline = timelineSteps.slice(0, Math.max(1, reachedIdx + 1)).map((st, sIdx) => ({
      status: st,
      timestamp: isoDaysFromNow(orderOffset, 8 + sIdx),
      note:
        st === 'Order Placed'
          ? 'Customer checkout recorded (simulated payment).'
          : st === 'Order Confirmed'
          ? 'FEFO batch stock reserved from cold hub.'
          : st === 'Processing'
          ? 'Freshness inspection and crate picking.'
          : st === 'Packed'
          ? 'Sealed in insulated farm-direct delivery bag.'
          : st === 'Out for Delivery'
          ? 'Dispatched via local EV delivery rider.'
          : 'Delivered to customer doorstep.',
    }));

    return {
      id,
      customerId: idx % customerSeedNames.length === 0 ? 'USR-CUST-1' : `USR-CUST-${(idx % customerSeedNames.length) + 1}`,
      customerName: cust.name,
      email: cust.email,
      phone: cust.phone,
      address: cust.address,
      deliverySlot: idx % 2 === 0 ? 'Morning · 7:00 AM – 9:00 AM' : 'Evening · 5:00 PM – 7:00 PM',
      paymentMethod: idx % 3 === 0 ? 'UPI (Simulated)' : idx % 3 === 1 ? 'Card (Simulated)' : 'Cash on Delivery (Simulated)',
      paymentStatus: idx % 3 === 2 && status !== 'Delivered' ? 'Pending COD' : 'Simulated Paid',
      items,
      subtotal,
      discount,
      deliveryCharge,
      totalAmount,
      status,
      createdAt: isoDaysFromNow(orderOffset, 8),
      estimatedDelivery: status === 'Delivered' ? 'Delivered' : idx % 2 === 0 ? 'Today by 7:00 PM' : 'Tomorrow by 9:00 AM',
      assignedDriver: ['Ramesh Rider', 'Satish EV-04', 'Kalyan EV-07'][idx % 3],
      allocations: allocs,
      timeline,
    };
  });

  // Quality Inspections & Spoilage Assessments
  const qualityInspections: QualityInspection[] = [
    {
      id: 'QIN-001',
      batchId: produceBatches[0].id,
      crop: 'Tomato',
      inspectorName: 'Dr. Kavya Rao (Simulated)',
      inspectedAt: isoDaysFromNow(0, 7),
      classification: 'Overripe',
      confidencePct: 86,
      recommendedAction: 'Split 300 kg to immediate retail, divert 150 kg to puree processing, inspect 30 kg, discard 20 kg.',
      allocationSplit: { freshRetailKg: 300, processingKg: 150, inspectionHoldKg: 30, rejectedKg: 20 },
      source: 'simulated_engine',
    },
    {
      id: 'QIN-002',
      batchId: produceBatches[2].id,
      crop: 'Spinach',
      inspectorName: 'Sandeep Kulkarni (Simulated)',
      inspectedAt: isoDaysFromNow(0, 8),
      classification: 'Bruised',
      confidencePct: 82,
      recommendedAction: 'Chamber B temperature elevated; move crisp bundles to morning orders and cull wilted outer leaves.',
      allocationSplit: { freshRetailKg: 260, processingKg: 80, inspectionHoldKg: 40, rejectedKg: 20 },
      source: 'simulated_engine',
    },
    {
      id: 'QIN-003',
      batchId: produceBatches[20].id,
      crop: 'Banana',
      inspectorName: 'Raghavendra Rao (Simulated)',
      inspectedAt: isoDaysFromNow(0, 8),
      classification: 'Overripe',
      confidencePct: 91,
      recommendedAction: 'Prioritize immediate retail discount bundle and bakery/pulp processing transfer.',
      allocationSplit: { freshRetailKg: 320, processingKg: 340, inspectionHoldKg: 60, rejectedKg: 40 },
      source: 'simulated_engine',
    },
    {
      id: 'QIN-004',
      batchId: produceBatches[8].id,
      crop: 'Green chilli',
      inspectorName: 'Karthik Reddy (Simulated)',
      inspectedAt: isoDaysFromNow(-1, 14),
      classification: 'Healthy',
      confidencePct: 94,
      recommendedAction: 'Maintain 8°C airflow storage and allocate normally via FEFO.',
      allocationSplit: { freshRetailKg: 280, processingKg: 10, inspectionHoldKg: 10, rejectedKg: 0 },
      source: 'simulated_engine',
    },
    {
      id: 'QIN-005',
      batchId: produceBatches[14].id,
      crop: "Lady's finger",
      inspectorName: 'Priya Nair (Simulated)',
      inspectedAt: isoDaysFromNow(0, 6),
      classification: 'Pest-damaged',
      confidencePct: 79,
      recommendedAction: 'Screen out tip-bored pods before retail bagging; hold uncertain crate for re-check.',
      allocationSplit: { freshRetailKg: 195, processingKg: 35, inspectionHoldKg: 18, rejectedKg: 12 },
      source: 'simulated_engine',
    },
    {
      id: 'QIN-006',
      batchId: produceBatches[21].id,
      crop: 'Mango',
      inspectorName: 'Raghavendra Rao (Simulated)',
      inspectedAt: isoDaysFromNow(-1, 12),
      classification: 'Healthy',
      confidencePct: 95,
      recommendedAction: 'Optimal firmness and brix; ready for premium fresh retail crates.',
      allocationSplit: { freshRetailKg: 540, processingKg: 25, inspectionHoldKg: 15, rejectedKg: 0 },
      source: 'simulated_engine',
    },
  ];

  const spoilageAssessments: SpoilageAssessment[] = produceBatches.slice(0, 12).map((b) => {
    const profile = profileMap.get(b.crop)!;
    const cmp = storageCompartments.find((c) => c.id === b.compartmentId);
    const remaining = Math.max(0, daysUntil(b.expiryDate, new Date('2026-12-18T00:00:00Z')));
    const res = computeShelfLifeRisk(remaining, profile.baseShelfLifeDays, cmp?.condition ?? 'optimal');
    return {
      id: `SPR-${b.id}`,
      batchId: b.id,
      crop: b.crop,
      remainingDays: remaining,
      riskLevel: res.riskLevel,
      riskScore: res.riskScore,
      recommendedChannel: res.channel as SpoilageAssessment['recommendedChannel'],
      rationale:
        res.riskLevel === 'critical'
          ? `Simulated model flagged ${b.crop} near expiry under elevated chamber conditions (${cmp?.temperatureC}°C).`
          : res.riskLevel === 'high'
          ? `Recommended rapid diversion to ${res.channel} within 24 hours.`
          : `Conditions remain stable; keep in standard FEFO queue.`,
      assessedAt: isoDaysFromNow(0, 8),
      source: 'simulated_engine',
    };
  });

  // Loss Records (distinct physical loss vs downgraded vs rescued!)
  const lossRecords: LossRecord[] = [
    { id: 'LOS-001', batchId: produceBatches[0].id, crop: 'Tomato', stage: 'Transit', warehouseName: 'Hyderabad Central Storage Facility', month: 'Dec 2026', receivedBasisKg: 500, physicalLossKg: 15, downgradedKg: 45, rescuedKg: 150, economicLossINR: 1380, reason: 'Crate compression during long haul', recordedAt: isoDaysFromNow(-1, 14) },
    { id: 'LOS-002', batchId: produceBatches[2].id, crop: 'Spinach', stage: 'Warehouse', warehouseName: 'Hyderabad Central Storage Facility', month: 'Dec 2026', receivedBasisKg: 400, physicalLossKg: 20, downgradedKg: 35, rescuedKg: 80, economicLossINR: 1420, reason: 'Leaf wilting from chamber temp drift', recordedAt: isoDaysFromNow(0, 6) },
    { id: 'LOS-003', batchId: produceBatches[20].id, crop: 'Banana', stage: 'Warehouse', warehouseName: 'Gudimalkapur Produce Vault', month: 'Dec 2026', receivedBasisKg: 760, physicalLossKg: 28, downgradedKg: 95, rescuedKg: 280, economicLossINR: 2150, reason: 'Accelerated ripening above 15°C', recordedAt: isoDaysFromNow(0, 7) },
    { id: 'LOS-004', batchId: produceBatches[7].id, crop: 'Brinjal', stage: 'Farm', warehouseName: 'Sangareddy Rural Packhouse', month: 'Nov 2026', receivedBasisKg: 320, physicalLossKg: 8, downgradedKg: 22, rescuedKg: 40, economicLossINR: 560, reason: 'Field grading rejects', recordedAt: isoDaysFromNow(-22, 10) },
    { id: 'LOS-005', batchId: produceBatches[3].id, crop: 'Potato', stage: 'Collection', warehouseName: 'Hyderabad Central Storage Facility', month: 'Nov 2026', receivedBasisKg: 1200, physicalLossKg: 15, downgradedKg: 40, rescuedKg: 90, economicLossINR: 620, reason: 'Mechanical digging cuts', recordedAt: isoDaysFromNow(-18, 12) },
    { id: 'LOS-006', batchId: produceBatches[10].id, crop: 'Carrot', stage: 'Retail', warehouseName: 'Bowenpally Cold Hub', month: 'Nov 2026', receivedBasisKg: 820, physicalLossKg: 10, downgradedKg: 28, rescuedKg: 65, economicLossINR: 740, reason: 'Broken tips sorted at pack line', recordedAt: isoDaysFromNow(-15, 11) },
    { id: 'LOS-007', batchId: produceBatches[21].id, crop: 'Mango', stage: 'Transit', warehouseName: 'Gudimalkapur Produce Vault', month: 'Oct 2026', receivedBasisKg: 580, physicalLossKg: 12, downgradedKg: 30, rescuedKg: 110, economicLossINR: 1690, reason: 'Minor bruising on lower tray layer', recordedAt: isoDaysFromNow(-48, 9) },
    { id: 'LOS-008', batchId: produceBatches[14].id, crop: "Lady's finger", stage: 'Farm', warehouseName: 'Sangareddy Rural Packhouse', month: 'Oct 2026', receivedBasisKg: 260, physicalLossKg: 12, downgradedKg: 18, rescuedKg: 32, economicLossINR: 780, reason: 'Over-mature fibrous pods', recordedAt: isoDaysFromNow(-40, 10) },
    { id: 'LOS-009', batchId: produceBatches[5].id, crop: 'Onion', stage: 'Warehouse', warehouseName: 'Sangareddy Rural Packhouse', month: 'Sep 2026', receivedBasisKg: 1100, physicalLossKg: 10, downgradedKg: 25, rescuedKg: 75, economicLossINR: 490, reason: 'Outer skin sprouting in moist corner', recordedAt: isoDaysFromNow(-75, 15) },
  ];

  const notifications: AppNotification[] = [
    { id: 'NTF-001', audience: 'admin', severity: 'critical', title: 'Critical delay: TS12-JK-7890 (Spinach)', message: 'Simulated reefer temperature climbed to 6.4°C near Kollur ORR Exit. Prioritize dock transfer.', createdAt: isoDaysFromNow(0, 8), read: false, linkView: 'transport' },
    { id: 'NTF-002', audience: 'admin', severity: 'warning', title: 'Storage warning: Compartment B (Spinach)', message: 'Current reading 4.2°C / 91% RH is outside recommended 0–2°C leafy green range.', createdAt: isoDaysFromNow(0, 7), read: false, linkView: 'storage' },
    { id: 'NTF-003', audience: 'admin', severity: 'warning', title: 'Capacity > 90%: Bay 2 — Brassicas', message: 'Cabbage utilization reached 94%. Avoid further inbound stacking until dispatch.', createdAt: isoDaysFromNow(0, 7), read: false, linkView: 'storage' },
    { id: 'NTF-004', audience: 'admin', severity: 'info', title: 'New harvest request: Ramesh Kumar', message: '500 kg Tomato ready today in Chevella awaiting acceptance and vehicle assignment.', createdAt: isoDaysFromNow(0, 5), read: false, linkView: 'requests' },
    { id: 'NTF-005', audience: 'admin', severity: 'info', title: 'New customer order: ORD-2026-125', message: 'Order awaiting confirmation and FEFO batch verification.', createdAt: isoDaysFromNow(0, 8), read: false, linkView: 'orders' },
    { id: 'NTF-006', audience: 'customer', userId: 'USR-CUST-1', severity: 'success', title: 'Order ORD-2026-101 Delivered', message: 'Fresh farm produce delivered to Jubilee Hills with full batch journey available.', createdAt: isoDaysFromNow(-1, 12), read: false },
  ];

  const activityLogs: AdminActivityLog[] = [
    { id: 'LOG-001', actor: 'Admin Operations', action: 'Scheduled vehicle TS08-CD-5678 for Nalgonda chilli pickup', entityType: 'FarmerRequest', entityId: 'REQ-2026-005', timestamp: isoDaysFromNow(0, 6) },
    { id: 'LOG-002', actor: 'Post-Harvest Engine', action: 'Flagged Compartment B spinach temperature deviation (4.2°C)', entityType: 'StorageCompartment', entityId: 'CMP-02', timestamp: isoDaysFromNow(0, 7) },
    { id: 'LOG-003', actor: 'Admin Operations', action: 'Confirmed FEFO allocation for customer order ORD-2026-122', entityType: 'CustomerOrder', entityId: 'ORD-2026-122', timestamp: isoDaysFromNow(0, 8) },
  ];

  return {
    farmers,
    farmerRequests,
    harvestRecords,
    produceBatches,
    vehicles,
    transportAssignments,
    warehouses,
    storageCompartments,
    storageReadings,
    storageAlerts,
    cropStorageProfiles,
    qualityInspections,
    spoilageAssessments,
    customerOrders,
    lossRecords,
    notifications,
    activityLogs,
    products,
  };
}
