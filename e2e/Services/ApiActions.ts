import { faker } from '@faker-js/faker';
import { get } from 'http';

// ==========================================
// UTILS & HELPERS
// ==========================================
export const apiStorage = {
    // Identifiers
    batch_uuid: "",
    item_uuids: [] as string[],
    barcodes: [] as string[],
    correspondence_codes: [] as string[],
    weight_correspondence: 0,
    // Grouping Identifiers
    dispatch_codes: [] as string[],
    bag_codes: [] as string[],
    s9bag_codes: [] as string[],
    consignment_codes: [] as string[],

    // Operational State
    current_dispatch_bag_count: 0,
    dispatch_code_for_packing: [] as string[],

    // Verification Data
    data_to_verify: {
        CN31: {
            impc_from_code: "",
            impc_to_code: "",
            service_code: { category: "", subclass: "" },
        },
        CN33: {},
        CN35: {},
        CN36: {},
        CN38: {},
        CN45: {}
    }
};

/**
 * Проверка значения на "пустоту" (undefined, null, пустая строка, пустой массив/объект)
 */
const isEmpty = (val: any): boolean =>
    val === undefined ||
    val === null ||
    (typeof val === 'string' && val.trim() === '') ||
    (Array.isArray(val) && val.length === 0) ||
    (typeof val === 'object' && Object.keys(val).length === 0);

/**
 * Генерация случайного вложения (Attachment)
 */
const generateRandomAttachment = () => ({
    description: faker.commerce.productName(),
    declared_value: parseFloat(faker.commerce.price({ min: 10, max: 500 })),
    quantity: faker.number.int({ min: 1, max: 5 }),
    weight: faker.number.int({ min: 100, max: 2000 }),
    hs_code: faker.helpers.arrayElement(["84713000", "85171300", "95030010"]),
    country_of_origin: "US"
});

/**
 * Генерация трек-номера (UPS style)
 */
const generateTrackingNumber = () => `1Z${faker.string.alphanumeric(16).toUpperCase()}`;

// ==========================================
// DATA GENERATORS
// ==========================================

export const fillCorrespondence = (input: any = {}) => {
    // Вспомогательная функция для выбора значения или фоллбэка
    const getVal = (val: any, fallback: any) => (isEmpty(val) ? fallback : val);


    const inputAttachments = Array.isArray(input.attachments) && input.attachments.length > 0
        ? input.attachments
        : [{}];
    apiStorage.weight_correspondence = getVal(faker.number.int({ min: 100, max: 600 }), input.weight_correspondence);


    const processedAttachments = inputAttachments.map((att: any) => ({
        description: getVal(att.description, faker.commerce.productName()),
        quantity: getVal(att.quantity, faker.number.int({ min: 1, max: 5 })),
        weight: apiStorage.weight_correspondence,
       
        price: getVal(att.price, parseFloat(faker.commerce.price({ min: 10, max: 500 }))),
        tn_ved_group_code: getVal(att.tn_ved_group_code, faker.string.numeric(6)),
        country_of_origin: getVal(att.country_of_origin, "US")
    }));

    return {
        // Sender Info
        sender_country_code: getVal(input.sender_country_code, "US"),
        sender_fname: getVal(input.sender_fname, faker.person.firstName()),
        sender_lname: getVal(input.sender_lname, faker.person.lastName()),
        sender_city: getVal(input.sender_city, faker.location.city()),
        sender_zip: getVal(input.sender_zip, faker.location.zipCode()),
        sender_address: getVal(input.sender_address, faker.location.streetAddress()),
        sender_province: getVal(input.sender_province, faker.location.state()),

        // Destination Info
        destination_fname: getVal(input.destination_fname, faker.person.firstName()),
        destination_lname: getVal(input.destination_lname, faker.person.lastName()),
        destination_city: getVal(input.destination_city, faker.location.city()),
        destination_zip: getVal(input.destination_zip, faker.location.zipCode()),
        destination_address: getVal(input.destination_address, faker.location.streetAddress()),
        destination_province: getVal(input.destination_province, faker.location.state()),

        // Package Details
        weight: getVal(input.weight, apiStorage.weight_correspondence + 2),
        length: getVal(input.length, 1),
        width: getVal(input.width, 1),
        height: getVal(input.height, 1),

        // Customs & Attachments
        attachments_currency_code: getVal(input.attachments_currency_code, "USD"),
        ioss: getVal(input.ioss, "IM" + faker.string.numeric(10)),
        attachments_type: getVal(input.attachments_type, 1),
        attachments: processedAttachments,

        // Contacts & Meta
        correspondence_phones: (isEmpty(input.correspondence_phones) || isEmpty(input.correspondence_phones[0]))
            ? [{ phone: faker.phone.number() }]
            : input.correspondence_phones,
        correspondence_email: { email: getVal(input.correspondence_email?.email, faker.internet.email()) },
        aliases: isEmpty(input.aliases)
            ? ['test-' + faker.string.alphanumeric(8).toUpperCase()]
            : input.aliases,
    };
};

// ==========================================
// STATE MANAGEMENT
// ==========================================


// ==========================================
// API ACTIONS MAPPING
// ==========================================

type ApiActionHooks = {

    before?: (body: any, params: any, request?: any) => void;
    after?: (resBody: any, params: any) => void;

};

export const apiActions: Record<string, ApiActionHooks> = {

    // ------------------------------------------------------------------
    // BATCH Operations (Партии)
    // ------------------------------------------------------------------
    'CREATE_BATCH': {
        before: (body) => {
            if (body.airport_code === "-") {
                body.airport_code = faker.helpers.arrayElement(["JFK", "LAX", "MIA"]);
            }
            body.flight_number = `FL-${faker.number.int({ min: 100, max: 999 })}`;
        },
        after: (res) => { apiStorage.batch_uuid = res.batch_uuid; }
    },

    'PACK_BATCH': { before: (body) => { body.batch_uuid = apiStorage.batch_uuid; } },
    'DELETE_BATCH': { before: (body) => { body.batch_uuid = apiStorage.batch_uuid; } },
    'CHECK_STATUS': { before: (_, params) => { params.batch_uuid = apiStorage.batch_uuid; } },

    // ------------------------------------------------------------------
    // ITEM Operations (Посылки/Товары)
    // ------------------------------------------------------------------
    'CREATE_ITEM': {
        before: (body) => {
            body.batch_uuid = apiStorage.batch_uuid;
            body.tracking_number = generateTrackingNumber();
            body.attachments = [generateRandomAttachment()];
        },
        after: (res) => { apiStorage.item_uuids.push(res.item_uuid); }
    },

    'CREATE_ITEM_NOBATCH': {
        before: (body) => {
            body.tracking_number = generateTrackingNumber();
            body.attachments = [generateRandomAttachment()];
        }
    },

    'GET_CREATED_ITEM': {
        before: (_, params) => {
            params.item_uuid = apiStorage.item_uuids.shift();
        }
    },

    // ------------------------------------------------------------------
    // CORRESPONDENCE Operations (Корреспонденция)
    // ------------------------------------------------------------------
    'CREATE_CORR': {
        before: (body) => { Object.assign(body, fillCorrespondence(body)); },
        after: (res) => {
            apiStorage.barcodes.push(res.barcode);
            apiStorage.correspondence_codes.push(res.correspondence_code);


        }
    },

    'LOAD_CORRESPONDENCE': {
        before: (body) => { Object.assign(body, fillCorrespondence(body)); },
        after: (res) => {
            apiStorage.barcodes.push(res.barcode);
            apiStorage.correspondence_codes.push(res.correspondence_code);
        }
    },

    'GENERATE_PDF': {
        before: (_, params) => {
            params.correspondence_code = apiStorage.correspondence_codes.shift();
        }
    },

    'GENERATE_PDF_ALL': {
        before: (_, params) => {
            params.correspondence_code = apiStorage.correspondence_codes.shift();
        }
    },

    // ------------------------------------------------------------------
    // DISPATCH Operations (Диспатчи/Депеши)
    // ------------------------------------------------------------------
    'CREATE_DISPATCH': {
        after: (res) => { apiStorage.dispatch_codes.push(res.dispatch_code); }
    },

    'LOAD_DISPATCH': {
        after: (res) => {
            apiStorage.dispatch_codes.push(res.dispatch_code);
            apiStorage.dispatch_code_for_packing.push(res.dispatch_code);
        }
    },

    'PACK_DISPATCH': {
        before: (_, params) => {
            params.dispatch_code = apiStorage.dispatch_codes.shift();

            console.log(apiStorage);
        }
    },

    'PACK_DISPATCH_SERIAL': {
        before: (_, params) => {
            // Использует первый диспатч, но не удаляет его (для многократного добавления)
            params.dispatch_code = apiStorage.dispatch_codes[0];
        }
    },

    'PACK_ALL_DISPATCHES': {
        before: (_, params) => {
            params.dispatch_code = apiStorage.dispatch_code_for_packing.shift();
        }
    },

    'GET_DISPATCH_INFO_CNs': {
        before: (_, params) => {
            params.dispatch_code = apiStorage.dispatch_codes.shift();
        },
        after: (res) => {
            console.log("Dispatch Info:", res);

            apiStorage.data_to_verify.CN31.impc_from_code = res.impc_from_code;
            apiStorage.data_to_verify.CN31.impc_to_code = res.impc_to_code;

            // Безопасный парсинг service_code
            const serviceParts = (res.service_code || "").split("_");
            apiStorage.data_to_verify.CN31.service_code.category = serviceParts[1]?.toUpperCase() || "";
            apiStorage.data_to_verify.CN31.service_code.subclass = serviceParts[2]?.toUpperCase() || "";

            console.log("Verified CN31 Data:", apiStorage.data_to_verify.CN31);
        }
    },

    // ------------------------------------------------------------------
    // BAG Operations (Мешки)
    // ------------------------------------------------------------------
    'CREATE_BAG': {
        before: (body) => {
            body.dispatch_code = apiStorage.dispatch_codes.shift();

            
            body.correspondence.push(...apiStorage.correspondence_codes);
            body.weight = apiStorage.weight_correspondence + 2;
            body.weight_net = 2;
            apiStorage.correspondence_codes = [];
        },
        after: (res) => {
            apiStorage.bag_codes.push(res.bag_code);
            apiStorage.s9bag_codes.push(res.bag_code);
        }
    },

    'CREATE_BAG_SERIAL': {
        before: (body) => {

            console.log(apiStorage);
            body.weight = apiStorage.weight_correspondence + 2;
            body.weight_net = 2;

            body.dispatch_code = apiStorage.dispatch_codes[0];
            body.correspondence.push(...apiStorage.correspondence_codes);
            apiStorage.correspondence_codes = [];
        },
        after: (res) => {
            apiStorage.bag_codes.push(res.bag_code);

        }
    },

    'LOAD_BAG': {
        before: (body, params) => {
            if (apiStorage.dispatch_codes.length === 0) {
                throw new Error("No dispatch_codes in apiStorage to load bag into!");
            }
            body.dispatch_code = apiStorage.dispatch_codes[0];
            body.weight = apiStorage.weight_correspondence + 2;
            body.weight_net = 2;
            const corrPerBag = params.corr_count ? parseInt(params.corr_count, 10) : 1;
            body.correspondence.push(...apiStorage.correspondence_codes.splice(0, corrPerBag));

            apiStorage.current_dispatch_bag_count++;

            // Проверка финализации диспатча
            const bagsPerDispatch = params.bags_per_dispatch ? parseInt(params.bags_per_dispatch, 10) : 1;
            if (apiStorage.current_dispatch_bag_count >= bagsPerDispatch) {
                body.is_final = 1;
            }
        },
        after: (res, params) => {
            apiStorage.bag_codes.push(res.bag_code);

            // Ротация диспатчей при достижении лимита мешков
            const bagsPerDispatch = params.bags_per_dispatch ? parseInt(params.bags_per_dispatch, 10) : 1;
            if (apiStorage.current_dispatch_bag_count >= bagsPerDispatch) {
                apiStorage.dispatch_codes.shift();
                apiStorage.current_dispatch_bag_count = 0;
            }
        }
    },

    'PACK_BAG': {
        before: (_, params) => {
            console.log("Available bags to pack:", apiStorage.bag_codes);
            params.bag_code = apiStorage.bag_codes.shift();
        },
        after: (res) => {
            apiStorage.s9bag_codes.push(res.s9_code);
        }
    },

    'PACK_BAG_SERIAL': {
        before: (_, params) => {
            params.bag_code = apiStorage.bag_codes[0];
        },
        after: (res) => {
            apiStorage.s9bag_codes.push(res.s9_code);
        }
    },

    'PACK_ALL_BAGS': {
        before: (_, params) => {
            params.bag_code = apiStorage.bag_codes.shift();
        }
    },

    // ------------------------------------------------------------------
    // CONSIGNMENT Operations (Консигнации)
    // ------------------------------------------------------------------

    'GET_CONSIGMENT_LIST_SERIAL': {
        before: (_, params) => {
            params.consignment_code = apiStorage.consignment_codes[0];
        }
    },
    'GET_CONSIGNMENT_INFO_SERIAL': {
        before: (_, params) => {
            params.consignment_code = apiStorage.consignment_codes[0];
        }
    },
    'CREATE_CONSIGNATION': {
        before: (body) => {
            body.bags = [...apiStorage.s9bag_codes];
            apiStorage.s9bag_codes = [];
            apiStorage.bag_codes = [];
        },
        after: (res) => {
            apiStorage.consignment_codes.push(res.consignment_code);
        }
    },

    'DELETE_CONSIGNATION': {
        before: (_, params) => {
            params.consignment_code = apiStorage.consignment_codes.shift();
        }
    },

    // ------------------------------------------------------------------
    // TESTING & DEBUG
    // ------------------------------------------------------------------
    'TEST_API': {
        before: () => {
            console.log('Executing TEST_API action before');
        },
        after: (res) => {
            console.log("TEST_API response received:", res);
        }
    },




    'TRACK_GET': {
        before: async (body, params, request) => {


            if (trackerState.queue.length <= trackerState.lowWatermark && !trackerState.isLoading) {
                trackerState.isLoading = true;

                console.log(`📦 : ${trackerState.queue.length}, Offset: ${trackerState.offset})`);


                const fetchPromise = request.post('https://sg.kep.kg/API/correspondence/unpacked-list', {
                    data: {
                        offset: trackerState.offset,
                        rows: trackerState.batchToFetch
                    },
                    headers: { 'Authorization': `Bearer ${process.env.AUTH_TOKEN}` }
                }).then(async (response: { json: () => any; }) => {
                    const items = await response.json();
                    if (Array.isArray(items) && items.length > 0) {
                        trackerState.queue.push(...items);
                        trackerState.offset += trackerState.batchToFetch;
                    }
                    trackerState.isLoading = false;
                }).catch((err: { message: any; }) => {
                    console.error("❌ Ошибка при подгрузке буфера:", err.message);
                    trackerState.isLoading = false;
                });


                if (trackerState.queue.length === 0) {
                    await fetchPromise;
                }
            }


            while (trackerState.queue.length === 0 && trackerState.isLoading) {
                await new Promise(r => setTimeout(r, 50));
            }


            const currentItem = trackerState.queue.shift();

            if (currentItem) {
                params.barcode = currentItem.barcode;

            } else {
                throw new Error("Очередь пуста, а данные закончились на сервере.");
            }
        },
        after: (res) => {

        }
    }

};

const trackerState = {
    queue: [] as any[],
    offset: 0,
    isLoading: false,
    batchToFetch: 100,
    lowWatermark: 16
};