import { faker } from '@faker-js/faker';


export const apiStorage = {
    batch_uuid: "",
    item_uuids: [] as string[],
    barcodes: [] as string[],
    dispatch_codes: [] as string[],
    bag_codes: [] as string[],
    correspondence_codes: [] as string[],
    current_dispatch_bag_count: 0,
    dispatch_code_for_packing: [] as string[],
    data_to_verify: {
        CN31: {
            impc_from_code: "",
            impc_to_code: "",
            service_code: {
                category: "",
                subclass: ""
            },
        },
        CN33: {

        },
        CN35: {

        },
        CN36: {

        },
        CN38: {

        },
        CN45: {

        }
    }
};

const generateRandomAttachment = () => ({
    description: faker.commerce.productName(),
    declared_value: parseFloat(faker.commerce.price({ min: 10, max: 500 })),
    quantity: faker.number.int({ min: 1, max: 5 }),
    weight: faker.number.int({ min: 100, max: 2000 }),
    hs_code: faker.helpers.arrayElement(["84713000", "85171300", "95030010"]),
    country_of_origin: "US"
});

export const fillCorrespondence = (input: any = {}) => {
    const isEmpty = (val: any) =>
        val === undefined || val === null ||
        (typeof val === 'string' && val.trim() === '') ||
        (Array.isArray(val) && val.length === 0) ||
        (typeof val === 'object' && Object.keys(val).length === 0);

    const getVal = (val: any, fallback: any) => (isEmpty(val) ? fallback : val);

    const processedAttachments = (input.attachments || [{}]).map((att: any) => ({
        description: getVal(att.description, faker.commerce.productName()),
        quantity: getVal(att.quantity, faker.number.int({ min: 1, max: 5 })),
        weight: getVal(att.weight, faker.number.int({ min: 100, max: 2000 })),
        price: getVal(att.price, parseFloat(faker.commerce.price({ min: 10, max: 500 }))),
        tn_ved_group_code: getVal(att.tn_ved_group_code, faker.string.numeric(6)),
        country_of_origin: getVal(att.country_of_origin, "US")
    }));

    return {
        sender_country_code: getVal(input.sender_country_code, "US"),
        sender_fname: getVal(input.sender_fname, faker.person.firstName()),
        sender_lname: getVal(input.sender_lname, faker.person.lastName()),
        sender_city: getVal(input.sender_city, faker.location.city()),
        sender_zip: getVal(input.sender_zip, faker.location.zipCode()),
        sender_address: getVal(input.sender_address, faker.location.streetAddress()),
        sender_province: getVal(input.sender_province, faker.location.state()),
        destination_fname: getVal(input.destination_fname, faker.person.firstName()),
        destination_lname: getVal(input.destination_lname, faker.person.lastName()),
        destination_city: getVal(input.destination_city, faker.location.city()),
        destination_zip: getVal(input.destination_zip, faker.location.zipCode()),
        destination_address: getVal(input.destination_address, faker.location.streetAddress()),
        destination_province: getVal(input.destination_province, faker.location.state()),
        weight: getVal(input.weight, 0),
        length: getVal(input.length, 1),
        width: getVal(input.width, 1),
        height: getVal(input.height, 1),
        attachments_currency_code: getVal(input.attachments_currency_code, "USD"),
        ioss: getVal(input.ioss, "IM" + faker.string.numeric(10)),
        attachments_type: getVal(input.attachments_type, 1),
        attachments: processedAttachments,
        correspondence_phones: (isEmpty(input.correspondence_phones) || isEmpty(input.correspondence_phones[0]))
            ? [{ phone: faker.phone.number() }] : input.correspondence_phones,
        correspondence_email: { email: getVal(input.correspondence_email?.email, faker.internet.email()) },
        aliases: isEmpty(input.aliases) ? ['test-' + faker.string.alphanumeric(8).toUpperCase()] : input.aliases,
    };
};

export const apiActions: Record<string, {
    before?: (body: any, params: any) => void;
    after?: (resBody: any, params: any) => void;
}> = {
    'CREATE_BATCH': {
        before: (body) => {
            if (body.airport_code === "-") body.airport_code = faker.helpers.arrayElement(["JFK", "LAX", "MIA"]);
            body.flight_number = `FL-${faker.number.int({ min: 100, max: 999 })}`;
        },
        after: (res) => { apiStorage.batch_uuid = res.batch_uuid; }
    },
    'CREATE_ITEM': {
        before: (body) => {
            body.batch_uuid = apiStorage.batch_uuid;
            body.tracking_number = `1Z${faker.string.alphanumeric(16).toUpperCase()}`;
            body.attachments = [generateRandomAttachment()];
        },
        after: (res) => { apiStorage.item_uuids.push(res.item_uuid); }
    },
    'PACK_BATCH': { before: (body) => { body.batch_uuid = apiStorage.batch_uuid; } },
    'DELETE_BATCH': { before: (body) => { body.batch_uuid = apiStorage.batch_uuid; } },
    'CHECK_STATUS': { before: (body, params) => { params.batch_uuid = apiStorage.batch_uuid; } },
    'CREATE_ITEM_NOBATCH': {
        before: (body) => {
            body.tracking_number = `1Z${faker.string.alphanumeric(16).toUpperCase()}`;
            body.attachments = [generateRandomAttachment()];
        }
    },
    'GET_CREATED_ITEM': {
        before: (body, params) => {
            params.item_uuid = apiStorage.item_uuids.shift();
        }
    },
    'CREATE_CORR': {
        before: (body) => { Object.assign(body, fillCorrespondence(body)); },
        after: (res) => {
            apiStorage.barcodes.push(res.barcode);
            apiStorage.correspondence_codes.push(res.correspondence_code);
        }
    },
    'CREATE_DISPATCH': {
        after: (res) => { apiStorage.dispatch_codes.push(res.dispatch_code); }
    },
    'CREATE_BAG': {
        before: (body) => {
            body.dispatch_code = apiStorage.dispatch_codes.shift();
            body.correspondence.push(...apiStorage.correspondence_codes);
            apiStorage.correspondence_codes = [];
        },
        after: (res) => { apiStorage.bag_codes.push(res.bag_code); }
    },
    'GENERATE_PDF': { before: (body, params) => { params.correspondence_code = apiStorage.correspondence_codes.shift(); } },
    'CREATE_BAG_SERIAL': {
        before: (body) => {
            body.dispatch_code = apiStorage.dispatch_codes[0];
            body.correspondence.push(...apiStorage.correspondence_codes);
            apiStorage.correspondence_codes = [];
        },
        after: (res) => { apiStorage.bag_codes.push(res.bag_code); }
    },
    'PACK_BAG': { before: (body, params) => { params.bag_code = apiStorage.bag_codes.shift(); } },
    'PACK_DISPATCH': {
        before: (body, params) => {

            params.dispatch_code = apiStorage.dispatch_codes.shift();
        }
    },
    'PACK_DISPATCH_SERIAL': {
        before: (body, params) => {
            params.dispatch_code = apiStorage.dispatch_codes[0];
        }
    },
    'GET_DISPATCH_INFO_CNs': {
        before: (body, params) => {
            params.dispatch_code = apiStorage.dispatch_codes.shift();
        },
        after: (res) => {
            console.log(res);

          
        }
    },
    'LOAD_DISPATCH': {
        after: (res) => {
            apiStorage.dispatch_codes.push(res.dispatch_code);
            apiStorage.dispatch_code_for_packing.push(res.dispatch_code);
        }
    },
    'LOAD_CORRESPONDENCE': {
        before: (body) => { Object.assign(body, fillCorrespondence(body)); },
        after: (res) => {
            apiStorage.barcodes.push(res.barcode);
            apiStorage.correspondence_codes.push(res.correspondence_code);
        }
    },
    'LOAD_BAG': {
        before: (body, params) => {
            if (apiStorage.dispatch_codes.length === 0) throw new Error("No dispatch_codes in apiStorage!");
            body.dispatch_code = apiStorage.dispatch_codes[0];
            const corrPerBag = params.corr_count ? parseInt(params.corr_count) : 1;
            body.correspondence.push(...apiStorage.correspondence_codes.splice(0, corrPerBag));
            apiStorage.current_dispatch_bag_count++;
            const bagsPerDispatch = params.bags_per_dispatch ? parseInt(params.bags_per_dispatch) : 1;
            if (apiStorage.current_dispatch_bag_count >= bagsPerDispatch) body.is_final = 1;
        },
        after: (res, params) => {
            apiStorage.bag_codes.push(res.bag_code);
            const bagsPerDispatch = params.bags_per_dispatch ? parseInt(params.bags_per_dispatch) : 1;
            if (apiStorage.current_dispatch_bag_count >= bagsPerDispatch) {
                apiStorage.dispatch_codes.shift();
                apiStorage.current_dispatch_bag_count = 0;
            }
        }
    },
    'PACK_ALL_BAGS': { before: (body, params) => { params.bag_code = apiStorage.bag_codes.shift(); } },
    'PACK_ALL_DISPATCHES': { before: (body, params) => { params.dispatch_code = apiStorage.dispatch_code_for_packing.shift(); } },
    'GENERATE_PDF_ALL': { before: (body, params) => { params.correspondence_code = apiStorage.correspondence_codes.shift(); } },
    'TEST_API': {
        before: (body) => {
            console.log('Executing TEST_API action before');
        },
        after: (res) => {
            console.log("TEST_API response received with test_field:", res);
        }
    }
};