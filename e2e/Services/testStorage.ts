export const Storage = {
    logActions: [] as string[],

    uiStorage: {
        lastEntity: {} as any,
        letterBarecode: '',
        letterCode: '',
        dispatchCodes: {
            dispatchCode: '',
            dispatchS8: ''
        },
        bagCode: '',
        bagApidata: {
        },
        dispatchApidata: {
        },
        consignationApidata: {
        }
    },
    apiStorage: {

        batch_uuid: "",
        item_uuids: [] as string[],
        barcodes: [] as string[],
        correspondence_codes: [] as string[],
        weight_correspondence: 0,

        dispatch_codes: [] as string[],
        bag_codes: [] as string[],
        s9bag_codes: [] as string[],
        consignment_codes: [] as string[],


        current_dispatch_bag_count: 0,
        dispatch_code_for_packing: [] as string[],

    }





}