import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";

export type IAutoMessage = {
    _id: string;
    text: string;
    media?: { kind: "image" | "audio"; link: string };
    target: {
        status: string;
        pages: string[];
        category?: string;
        subcategories?: string[];
    };
    active: boolean;
    date_created: Date;
};

export const autoMessageSchema = new Schema({
    _id: { type: String, default: () => genString("sc") },
    text: { type: String, required: true, length: 2000 },
    media: {
        type: { kind: { type: String, required: true, enum: ["image", "audio"] }, link: { type: String, required: true } },
        required: false,
    },
    target: {
        type: {
            _id: false,
            status: String,
            pages: [String],
            category: String,
            subcategories: [String],
        },
        required: true,
    },
    active: { type: Boolean, default: false },
    date_created: { type: Date, default: Date.now },
});
