/**
 * Mock Data for Development
 * Replace with actual API calls in production
 */

export const mockData = {
    shops: [
        {
            id: 1,
            name: 'Green Valley Seeds',
            description: 'Premium quality seeds for all your farming needs',
            image: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=400',
            rating: 4.5,
            reviews: 234,
            phone: '+1234567890',
            email: 'info@greenvalleyseeds.com',
            address: '123 Farm Road, Agriculture City, AC 12345',
            distance: 5.2,
            categories: [
                { id: 1, name: 'Seeds', productCount: 45 },
                { id: 2, name: 'Organic', productCount: 32 }
            ],
            images: [
                'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=800',
                'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800',
                'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800',
                'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=800'
            ],
            videos: [],
            branches: [
                {
                    id: 1,
                    name: 'Main Branch - Agriculture City',
                    address: '123 Farm Road, Agriculture City, AC 12345',
                    phone: '+1234567890',
                    email: 'main@greenvalleyseeds.com',
                    mapLink: 'https://maps.google.com/?q=123+Farm+Road+Agriculture+City',
                    isMain: true,
                    city: 'Agriculture City',
                    state: 'AC',
                    zipCode: '12345',
                    workingHours: 'Mon-Sat: 8AM - 7PM, Sun: 9AM - 5PM',
                    manager: 'John Smith',
                    specialties: ['Vegetable Seeds', 'Flower Seeds', 'Herb Seeds']
                },
                {
                    id: 2,
                    name: 'Downtown Branch',
                    address: '456 Market Street, Downtown, AC 12346',
                    phone: '+1234567891',
                    email: 'downtown@greenvalleyseeds.com',
                    mapLink: 'https://maps.google.com/?q=456+Market+Street+Downtown',
                    isMain: false,
                    city: 'Downtown',
                    state: 'AC',
                    zipCode: '12346',
                    workingHours: 'Mon-Fri: 9AM - 6PM, Sat: 10AM - 4PM',
                    manager: 'Sarah Johnson',
                    specialties: ['Organic Seeds', 'Heirloom Seeds']
                },
                {
                    id: 3,
                    name: 'Westside Branch',
                    address: '789 Green Avenue, Westside, AC 12347',
                    phone: '+1234567892',
                    email: 'westside@greenvalleyseeds.com',
                    mapLink: 'https://maps.google.com/?q=789+Green+Avenue+Westside',
                    isMain: false,
                    city: 'Westside',
                    state: 'AC',
                    zipCode: '12347',
                    workingHours: 'Mon-Sat: 8AM - 6PM',
                    manager: 'Michael Brown',
                    specialties: ['Grain Seeds', 'Corn Seeds', 'Wheat Seeds']
                },
                {
                    id: 4,
                    name: 'North Valley Branch',
                    address: '321 Valley Road, North Valley, AC 12348',
                    phone: '+1234567893',
                    email: 'northvalley@greenvalleyseeds.com',
                    mapLink: 'https://maps.google.com/?q=321+Valley+Road+North+Valley',
                    isMain: false,
                    city: 'North Valley',
                    state: 'AC',
                    zipCode: '12348',
                    workingHours: 'Mon-Sat: 9AM - 7PM, Sun: 10AM - 3PM',
                    manager: 'Emily Davis',
                    specialties: ['Fruit Seeds', 'Tree Seeds', 'Berry Seeds']
                },
                {
                    id: 5,
                    name: 'Riverside Branch',
                    address: '555 River Street, Riverside, AC 12349',
                    phone: '+1234567894',
                    email: 'riverside@greenvalleyseeds.com',
                    mapLink: 'https://maps.google.com/?q=555+River+Street+Riverside',
                    isMain: false,
                    city: 'Riverside',
                    state: 'AC',
                    zipCode: '12349',
                    workingHours: 'Tue-Sat: 8AM - 6PM',
                    manager: 'David Wilson',
                    specialties: ['Legume Seeds', 'Bean Seeds', 'Pea Seeds']
                }
            ],
            owner: {
                name: 'John Smith',
                title: 'Founder & Owner',
                email: 'john@greenvalleyseeds.com',
                phone: '+1234567890'
            },
            workingHours: 'Mon-Sat: 9AM - 6PM, Sun: Closed',
            established: '2015',
            products: 150,
            sales: '500+'
        },
        {
            id: 2,
            name: 'Farm Tools Direct',
            description: 'Quality agricultural equipment and tools',
            image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400',
            rating: 4.8,
            reviews: 189,
            phone: '+1234567892',
            email: 'info@farmtoolsdirect.com',
            address: '789 Equipment Ave, Tool City, TC 54321',
            distance: 8.5,
            categories: [
                { id: 3, name: 'Equipment', productCount: 78 },
                { id: 4, name: 'Tools', productCount: 123 }
            ],
            images: [
                'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800',
                'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=800'
            ],
            videos: [],
            branches: [
                {
                    id: 1,
                    name: 'Main Store - Tool City',
                    address: '789 Equipment Ave, Tool City, TC 54321',
                    phone: '+1234567892',
                    email: 'info@farmtoolsdirect.com',
                    mapLink: 'https://maps.google.com/?q=789+Equipment+Ave+Tool+City',
                    isMain: true,
                    city: 'Tool City',
                    state: 'TC',
                    zipCode: '54321',
                    workingHours: 'Mon-Fri: 8AM - 7PM, Sat: 9AM - 5PM',
                    manager: 'Robert Lee',
                    specialties: ['Tractors', 'Plows', 'Harvesters']
                },
                {
                    id: 2,
                    name: 'East Side Branch',
                    address: '234 Industrial Park, East Side, TC 54322',
                    phone: '+1234567895',
                    email: 'eastside@farmtoolsdirect.com',
                    mapLink: 'https://maps.google.com/?q=234+Industrial+Park+East+Side',
                    isMain: false,
                    city: 'East Side',
                    state: 'TC',
                    zipCode: '54322',
                    workingHours: 'Mon-Sat: 8AM - 6PM',
                    manager: 'Lisa Anderson',
                    specialties: ['Hand Tools', 'Power Tools', 'Irrigation']
                },
                {
                    id: 3,
                    name: 'South District Branch',
                    address: '678 Farm Lane, South District, TC 54323',
                    phone: '+1234567896',
                    email: 'south@farmtoolsdirect.com',
                    mapLink: 'https://maps.google.com/?q=678+Farm+Lane+South+District',
                    isMain: false,
                    city: 'South District',
                    state: 'TC',
                    zipCode: '54323',
                    workingHours: 'Mon-Fri: 9AM - 6PM',
                    manager: 'James Martinez',
                    specialties: ['Sprayers', 'Tillers', 'Seeders']
                }
            ],
            owner: {
                name: 'Sarah Johnson',
                title: 'Shop Owner',
                email: 'sarah@farmtoolsdirect.com',
                phone: '+1234567892'
            },
            workingHours: 'Mon-Fri: 8AM - 7PM, Sat: 9AM - 5PM',
            established: '2010',
            products: 200,
            sales: '800+'
        },
        {
            id: 3,
            name: 'Organic Fertilizers Co.',
            description: 'Eco-friendly fertilizers for sustainable farming',
            image: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400',
            rating: 4.6,
            reviews: 156,
            phone: '+1234567893',
            email: 'info@organicfert.com',
            address: '321 Green Lane, Eco City, EC 98765',
            distance: 12.3,
            categories: [
                { id: 5, name: 'Fertilizers', productCount: 56 },
                { id: 2, name: 'Organic', productCount: 89 }
            ],
            images: [
                'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=800',
                'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800'
            ],
            videos: [],
            branches: [
                {
                    id: 1,
                    name: 'Headquarters - Eco City',
                    address: '321 Green Lane, Eco City, EC 98765',
                    phone: '+1234567893',
                    email: 'info@organicfert.com',
                    mapLink: 'https://maps.google.com/?q=321+Green+Lane+Eco+City',
                    isMain: true,
                    city: 'Eco City',
                    state: 'EC',
                    zipCode: '98765',
                    workingHours: 'Mon-Sat: 9AM - 6PM',
                    manager: 'Patricia Green',
                    specialties: ['Organic Compost', 'Bio-Fertilizers', 'Soil Amendments']
                },
                {
                    id: 2,
                    name: 'Green Park Branch',
                    address: '890 Park Avenue, Green Park, EC 98766',
                    phone: '+1234567897',
                    email: 'greenpark@organicfert.com',
                    mapLink: 'https://maps.google.com/?q=890+Park+Avenue+Green+Park',
                    isMain: false,
                    city: 'Green Park',
                    state: 'EC',
                    zipCode: '98766',
                    workingHours: 'Mon-Fri: 8AM - 5PM',
                    manager: 'Thomas White',
                    specialties: ['Liquid Fertilizers', 'Foliar Sprays']
                },
                {
                    id: 3,
                    name: 'Eco Plaza Branch',
                    address: '147 Plaza Street, Eco Plaza, EC 98767',
                    phone: '+1234567898',
                    email: 'ecoplaza@organicfert.com',
                    mapLink: 'https://maps.google.com/?q=147+Plaza+Street+Eco+Plaza',
                    isMain: false,
                    city: 'Eco Plaza',
                    state: 'EC',
                    zipCode: '98767',
                    workingHours: 'Tue-Sat: 9AM - 6PM',
                    manager: 'Nancy Clark',
                    specialties: ['Worm Castings', 'Mycorrhizae', 'Beneficial Bacteria']
                },
                {
                    id: 4,
                    name: 'Sustainability Center',
                    address: '963 Sustainable Way, Eco City, EC 98768',
                    phone: '+1234567899',
                    email: 'sustainability@organicfert.com',
                    mapLink: 'https://maps.google.com/?q=963+Sustainable+Way+Eco+City',
                    isMain: false,
                    city: 'Eco City',
                    state: 'EC',
                    zipCode: '98768',
                    workingHours: 'Mon-Sat: 8AM - 7PM',
                    manager: 'Christopher Taylor',
                    specialties: ['Organic Matter', 'Green Manure', 'Compost Tea']
                }
            ],
            owner: {
                name: 'Michael Brown',
                title: 'Managing Director',
                email: 'michael@organicfert.com',
                phone: '+1234567893'
            },
            workingHours: 'Mon-Sat: 9AM - 6PM',
            established: '2018',
            products: 145,
            sales: '600+'
        }
    ],

    products: [
        {
            id: 1,
            name: 'Organic Tomato Seeds',
            category: 'Vegetable Seeds',
            price: 12.99,
            originalPrice: 15.99,
            discount: 19,
            rating: 4.7,
            reviews: 234,
            inStock: true,
            stock: 150,
            images: [
                'https://images.unsplash.com/photo-1592921870789-04563d55041c?w=800',
                'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=800',
                'https://images.unsplash.com/photo-1589927986089-35812378d1d4?w=800'
            ],
            description: 'Premium quality organic tomato seeds, perfect for home gardens and commercial farming.',
            shopId: 1,
            shopName: 'Organic Seeds Co.',
            features: [
                'Non-GMO certified',
                'High germination rate',
                'Suitable for all climates',
                'Organic certified'
            ],
            specifications: {
                'Weight': '50g',
                'Germination Time': '7-14 days',
                'Plant Spacing': '60cm',
                'Harvest Time': '75-80 days'
            },
            featured: true,
            tags: ['organic', 'vegetable', 'seeds'],
            sold: 150,
            createdAt: '2024-01-15'
        },
        {
            id: 2,
            name: 'Premium Corn Seeds',
            category: 'Vegetable Seeds',
            price: 18.50,
            originalPrice: 22.00,
            discount: 18,
            rating: 4.8,
            reviews: 189,
            inStock: true,
            stock: 200,
            images: [
                'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=800',
                'https://images.unsplash.com/photo-1603569283847-aa295f0d016a?w=800'
            ],
            description: 'High-yield sweet corn seeds with excellent taste and texture.',
            shopId: 1,
            shopName: 'Organic Seeds Co.',
            features: [
                'Sweet variety',
                'Disease resistant',
                'High yield',
                'Excellent flavor'
            ],
            specifications: {
                'Weight': '100g',
                'Germination Time': '5-10 days',
                'Plant Spacing': '30cm',
                'Harvest Time': '60-70 days'
            },
            featured: true,
            tags: ['organic', 'vegetable', 'seeds'],
            sold: 200,
            createdAt: '2024-01-20'
        },
        {
            id: 3,
            name: 'Organic Fertilizer Mix',
            category: 'Fertilizers',
            price: 24.99,
            originalPrice: null,
            discount: 0,
            rating: 4.9,
            reviews: 412,
            inStock: true,
            stock: 85,
            images: [
                'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800',
                'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800'
            ],
            description: 'Complete organic fertilizer mix for all types of plants and vegetables.',
            shopId: 2,
            shopName: 'Green Farm Supplies',
            features: [
                '100% organic',
                'Slow release formula',
                'Enriched with minerals',
                'Eco-friendly'
            ],
            specifications: {
                'Weight': '5kg',
                'NPK Ratio': '5-5-5',
                'Coverage': '50 sq meters',
                'Application': 'Every 2-3 weeks'
            },
            featured: true,
            tags: ['organic', 'fertilizer', 'garden'],
            sold: 85,
            createdAt: '2024-02-10'
        },
        {
            id: 4,
            name: 'Garden Hand Tools Set',
            category: 'Equipment',
            price: 45.00,
            originalPrice: 60.00,
            discount: 25,
            rating: 4.6,
            reviews: 156,
            inStock: true,
            stock: 45,
            images: [
                'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800',
                'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
            ],
            description: 'Professional quality 5-piece garden tool set with ergonomic handles.',
            shopId: 3,
            shopName: 'Farm Tools Direct',
            features: [
                'Stainless steel',
                'Ergonomic design',
                'Weather resistant',
                '2-year warranty'
            ],
            specifications: {
                'Pieces': '5',
                'Material': 'Stainless Steel',
                'Handle': 'Rubber Grip',
                'Weight': '2.5kg'
            },
            featured: true,
            tags: ['tools', 'garden', 'equipment'],
            sold: 45,
            createdAt: '2024-03-05'
        },
        {
            id: 5,
            name: 'Hydroponic Growing System',
            category: 'Equipment',
            price: 299.99,
            originalPrice: 399.99,
            discount: 25,
            rating: 4.8,
            reviews: 89,
            inStock: true,
            stock: 15,
            images: [
                'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=800',
                'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
            ],
            description: 'Complete hydroponic system for indoor vegetable cultivation.',
            shopId: 3,
            shopName: 'Farm Tools Direct',
            features: [
                'LED grow lights included',
                'Automatic water circulation',
                'Nutrient reservoir',
                'Easy to set up'
            ],
            specifications: {
                'Size': '120cm x 60cm',
                'Capacity': '12 plants',
                'Power': '150W',
                'Water Capacity': '50L'
            },
            featured: true,
            tags: ['hydroponics', 'growing system', 'indoor gardening'],
            sold: 15,
            createdAt: '2024-04-10'
        },
        {
            id: 6,
            name: 'Organic Pest Control Spray',
            category: 'Pesticides',
            price: 19.99,
            originalPrice: null,
            discount: 0,
            rating: 4.5,
            reviews: 267,
            inStock: true,
            stock: 120,
            images: [
                'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=800',
                'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?w=800'
            ],
            description: 'Safe and effective organic pest control for all garden plants.',
            shopId: 2,
            shopName: 'Green Farm Supplies',
            features: [
                'Non-toxic formula',
                'Safe for beneficial insects',
                'Ready to use',
                'Organic certified'
            ],
            specifications: {
                'Volume': '1L',
                'Active Ingredients': 'Neem Oil, Garlic Extract',
                'Application': 'Spray coverage',
                'Frequency': 'Weekly'
            },
            featured: true,
            tags: ['organic', 'pest control', 'garden'],
            sold: 120,
            createdAt: '2024-05-15'
        },
        {
            id: 7,
            name: 'Cucumber Seeds - Hybrid',
            category: 'Vegetable Seeds',
            price: 14.50,
            originalPrice: null,
            discount: 0,
            rating: 4.7,
            reviews: 178,
            inStock: true,
            stock: 95,
            images: [
                'https://images.unsplash.com/photo-1589927986089-35812378d1d4?w=800',
                'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=800'
            ],
            description: 'High-yielding hybrid cucumber seeds with excellent disease resistance.',
            shopId: 1,
            shopName: 'Organic Seeds Co.',
            features: [
                'Disease resistant',
                'High yield',
                'Crisp texture',
                'Early maturity'
            ],
            specifications: {
                'Weight': '25g',
                'Germination': '5-7 days',
                'Spacing': '45cm',
                'Harvest': '50-55 days'
            },
            featured: true,
            tags: ['organic', 'vegetable', 'seeds'],
            sold: 95,
            createdAt: '2024-06-20'
        },
        {
            id: 8,
            name: 'Drip Irrigation Kit',
            category: 'Equipment',
            price: 89.99,
            originalPrice: 120.00,
            discount: 25,
            rating: 4.9,
            reviews: 234,
            inStock: true,
            stock: 32,
            images: [
                'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800',
                'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
            ],
            description: 'Complete drip irrigation system for efficient water management.',
            shopId: 3,
            shopName: 'Farm Tools Direct',
            features: [
                'Water-saving design',
                'Easy installation',
                'Adjustable flow',
                'Covers 50m²'
            ],
            specifications: {
                'Length': '50m',
                'Emitters': '100',
                'Flow Rate': '2L/hr per emitter',
                'Material': 'UV-resistant'
            },
            featured: true,
            tags: ['irrigation', 'water management', 'equipment'],
            sold: 32,
            createdAt: '2024-07-25'
        }
    ],

    auctions: [
        {
            id: 1,
            title: 'Professional Tractor - John Deere 5075E',
            category: 'Equipment',
            startingBid: 15000,
            currentBid: 22500,
            minIncrement: 500,
            bidCount: 15,
            endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'active',
            images: [
                'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=800',
                'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800'
            ],
            description: 'Well-maintained John Deere 5075E tractor with 2000 hours of use.',
            sellerId: 101,
            sellerName: 'Johnson Farms',
            sellerRating: 4.8,
            specifications: {
                'Year': '2020',
                'Hours': '2000',
                'Horsepower': '75 HP',
                'Transmission': '12F/12R',
                'Condition': 'Excellent'
            }
        },
        {
            id: 2,
            title: 'Organic Produce Bundle - 500kg Mixed Vegetables',
            category: 'Produce',
            startingBid: 1000,
            currentBid: 1850,
            minIncrement: 50,
            bidCount: 12,
            endDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'active',
            images: [
                'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800',
                'https://images.unsplash.com/photo-1590682680588-2f3d2c0f4b37?w=800'
            ],
            description: 'Fresh organic vegetables - tomatoes, cucumbers, peppers, and lettuce.',
            sellerId: 102,
            sellerName: 'Green Valley Organic',
            sellerRating: 4.9,
            specifications: {
                'Total Weight': '500kg',
                'Varieties': '4 types',
                'Quality': 'Grade A',
                'Organic': 'Certified',
                'Pickup': 'Same day'
            }
        }
    ],

    information: [
        {
            id: 1,
            title: 'Best Practices for Organic Farming',
            excerpt: 'Learn the fundamentals of organic farming and sustainable agriculture practices.',
            description: 'Complete guide to organic farming techniques and certification.',
            category: 'Organic Farming',
            image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800',
            featuredImage: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1200',
            pdf: 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf',
            author: {
                name: 'Dr. Sarah Johnson',
                title: 'Agricultural Expert',
                bio: 'Expert in sustainable farming with 20 years of experience.'
            },
            publishedDate: '2024-10-15',
            date: '2024-10-15',
            readTime: '8 min read',
            views: 1250,
            likes: 85,
            tags: ['organic', 'sustainable', 'farming'],
            content: `
                <h3>Introduction to Organic Farming</h3>
                <p>Organic farming is a method of crop and livestock production that involves much more than choosing not to use pesticides, fertilizers, genetically modified organisms, antibiotics and growth hormones. It is a holistic system designed to optimize the productivity and fitness of diverse communities within the agro-ecosystem.</p>
                
                <h3>Key Principles of Organic Farming</h3>
                <ul>
                    <li><strong>Health:</strong> Organic farming should sustain and enhance the health of soil, plant, animal, human and planet as one and indivisible.</li>
                    <li><strong>Ecology:</strong> Organic farming should be based on living ecological systems and cycles, work with them, emulate them and help sustain them.</li>
                    <li><strong>Fairness:</strong> Organic farming should build on relationships that ensure fairness with regard to the common environment and life opportunities.</li>
                    <li><strong>Care:</strong> Organic farming should be managed in a precautionary and responsible manner to protect the health and well-being of current and future generations and the environment.</li>
                </ul>
                
                <h3>Benefits of Organic Farming</h3>
                <p>Organic farming offers numerous benefits including:</p>
                <ul>
                    <li>Improved soil health and structure</li>
                    <li>Reduced environmental impact</li>
                    <li>Healthier produce for consumers</li>
                    <li>Better biodiversity</li>
                    <li>Sustainable farming practices</li>
                </ul>

                <h3>Getting Started with Organic Farming</h3>
                <p>To begin your organic farming journey, start with these steps:</p>
                <ol>
                    <li>Learn about organic certification requirements in your area</li>
                    <li>Test and improve your soil quality</li>
                    <li>Choose appropriate crops for your climate</li>
                    <li>Implement natural pest control methods</li>
                    <li>Maintain detailed records of your practices</li>
                </ol>

                <h3>Conclusion</h3>
                <p>Organic farming is not just a farming method—it's a commitment to environmental stewardship, animal welfare, and producing healthy food. While it may require more effort initially, the long-term benefits for both farmers and consumers make it a worthwhile investment.</p>
            `,
            specifications: {
                'Difficulty Level': 'Intermediate',
                'Time Investment': 'High',
                'Initial Cost': 'Medium to High',
                'ROI Timeline': '3-5 years'
            },
            features: [
                'No synthetic pesticides or fertilizers',
                'Crop rotation practices',
                'Natural pest management',
                'Soil conservation techniques',
                'Sustainable water management'
            ],
            references: [
                {
                    title: 'USDA Organic Standards',
                    url: 'https://www.usda.gov/topics/organic'
                },
                {
                    title: 'IFOAM - Organics International',
                    url: 'https://www.ifoam.bio/'
                }
            ]
        },
        {
            id: 2,
            title: 'Water Management in Agriculture',
            excerpt: 'Effective strategies for water conservation and irrigation management.',
            description: 'Learn how to optimize water usage in your farm for better yields.',
            category: 'Water Management',
            image: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=800',
            featuredImage: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=1200',
            author: {
                name: 'John Smith',
                title: 'Irrigation Specialist',
                bio: 'Water management expert with 15 years of experience in agricultural irrigation systems.'
            },
            publishedDate: '2024-10-20',
            date: '2024-10-20',
            readTime: '6 min read',
            views: 890,
            likes: 62,
            tags: ['water', 'irrigation', 'conservation'],
            content: `
                <h3>Importance of Water Management</h3>
                <p>Water is one of the most critical resources in agriculture. Proper water management ensures optimal crop growth while conserving this precious resource.</p>
                
                <h3>Modern Irrigation Techniques</h3>
                <ul>
                    <li>Drip irrigation systems</li>
                    <li>Sprinkler irrigation</li>
                    <li>Precision irrigation</li>
                    <li>Smart irrigation controllers</li>
                </ul>
            `,
            specifications: {},
            features: [],
            references: []
        },
        {
            id: 3,
            title: 'Pest Control Without Chemicals',
            excerpt: 'Natural and organic methods for controlling pests in your farm.',
            description: 'Discover eco-friendly pest control solutions that protect your crops.',
            category: 'Pest Control',
            image: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=800',
            featuredImage: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=1200',
            author: {
                name: 'Maria Garcia',
                title: 'Organic Farming Consultant',
                bio: 'Specializing in natural pest management and organic farming practices.'
            },
            publishedDate: '2024-10-25',
            date: '2024-10-25',
            readTime: '7 min read',
            views: 1105,
            likes: 78,
            tags: ['pest-control', 'organic', 'natural'],
            content: `
                <h3>Natural Pest Control Methods</h3>
                <p>Chemical-free pest control is possible and often more sustainable for long-term farm health.</p>
                
                <h3>Biological Control</h3>
                <ul>
                    <li>Introducing beneficial insects</li>
                    <li>Using predatory organisms</li>
                    <li>Maintaining biodiversity</li>
                </ul>
            `,
            specifications: {},
            features: [],
            references: []
        }
    ]
};