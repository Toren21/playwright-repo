| Action ID           | Логика подготовки (Before)                                                               | Логика после ответа (After)                          | Взаимодействие с хранилищем                                     |
|---------------------|------------------------------------------------------------------------------------------|------------------------------------------------------|-----------------------------------------------------------------|
| CREATE_BATCH        | Генерит airport_code и flight_number (faker).                                            | Сохраняет batch_uuid.                                | Пишет в batch_uuid.                                             |
| CREATE_ITEM         | Привязывает batch_uuid, генерит трек 1Z... и вложения.                                   | Сохраняет item_uuid.                                 | Читает batch_uuid, пишет в item_uuids.                          |
| PACK_BATCH          | Подставляет текущий batch_uuid.                                                          | —                                                    | Читает batch_uuid.                                              |
| DELETE_BATCH        | Подставляет текущий batch_uuid.                                                          | —                                                    | Читает batch_uuid.                                              |
| CHECK_STATUS        | Подставляет batch_uuid в params.                                                         | —                                                    | Читает batch_uuid.                                              |
| GET_CREATED_ITEM    | Подставляет item_uuid в params.                                                          | —                                                    | Извлекает (shift) из item_uuids.                                |
| CREATE_CORR         | Генерит полные данные письма/посылки.                                                    | Сохраняет barcode и correspondence_code.             | Пишет в barcodes, correspondence_codes.                         |
| LOAD_CORRESPONDENCE | Генерит полные данные письма/посылки.                                                    | Сохраняет barcode и correspondence_code.             | Пишет в barcodes, correspondence_codes.                         |
| GENERATE_PDF        | Подставляет correspondence_code в params.                                                | —                                                    | Извлекает (shift) из correspondence_codes.                      |
| CREATE_DISPATCH     | —                                                                                        | Сохраняет dispatch_code.                             | Пишет в dispatch_codes.                                         |
| LOAD_DISPATCH       | —                                                                                        | Сохраняет код в две очереди.                         | Пишет в dispatch_codes и dispatch_code_for_packing.             |
| CREATE_BAG          | Подставляет dispatch_code и все письма.                                                  | Сохраняет bag_code.                                  | Извлекает (shift) dispatch_codes, очищает correspondence_codes. |
| CREATE_BAG_SERIAL   | Берет депешу без удаления, подставляет письма.                                           | Сохраняет bag_code.                                  | Читает dispatch_codes[0], очищает correspondence_codes.         |
| LOAD_BAG            | Берет депешу. Отщипывает corr_count писем. Ставит is_final, если лимит мешков достигнут. | Сохраняет bag_code. Если депеша полная — удаляет её. | Читает/Извлекает dispatch_codes, режет correspondence_codes.    |
| PACK_BAG            | Подставляет bag_code в params.                                                           | —                                                    | Извлекает (shift) из bag_codes.                                 |
| PACK_DISPATCH       | Подставляет dispatch_code в params.                                                      | —                                                    | Извлекает (shift) из dispatch_codes.                            |
| PACK_ALL_BAGS       | Подставляет bag_code в params.                                                           | —                                                    | Извлекает (shift) из bag_codes.                                 |
| PACK_ALL_DISPATCHES | Подставляет dispatch_code в params.                                                      | —                                                    | Извлекает (shift) из dispatch_code_for_packing.                 |
| GENERATE_PDF_ALL    | Подставляет correspondence_code в params.                                                | —                                                    | Извлекает (shift) из correspondence_codes.                      |
| TEST_API            | Выводит лог ""Executing before"".                                                        | Выводит лог ответа.                                  | Только логирование.                                             |



Команда,Описание

npx playwright test: Запуск всех тестов во всех браузерах (headless).

npx playwright test --ui: Запуск тестов с видимым окном браузера.

npx playwright test --project=chromium: "Запуск только в одном браузере (chromium, firefox или webkit)."

npx playwright test tests/my-test.spec.ts: Запуск конкретного файла с тестами.

npx playwright test -g "CREATE_BAG":"Запуск тестов, содержащих в названии текст (grep)."

npx playwright test Regression_sg_stag --ui --workers=1 - запуск тестов из раздела регресии

npx playwright test Regression_sg_stag --grep='@Bot1' --workers=1 --project=chromium